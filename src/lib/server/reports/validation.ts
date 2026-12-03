import { createHash } from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import { z } from 'zod';

export const MAX_REPORT_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const uploadReportMetadataSchema = z.object({
	patientId: z.string().uuid('Please select a valid patient account'),
	reportTitle: z
		.string()
		.trim()
		.min(2, 'Report title must be at least 2 characters')
		.max(160, 'Report title must not exceed 160 characters'),
	testName: z
		.string()
		.trim()
		.min(2, 'Test name must be at least 2 characters')
		.max(120, 'Test name must not exceed 120 characters'),
	reportDate: z
		.string()
		.regex(/^\d{4}-\d{2}-\d{2}$/, 'Please provide a valid report date (YYYY-MM-DD)')
		.refine((val) => {
			const parsed = new Date(`${val}T00:00:00Z`);
			if (Number.isNaN(parsed.getTime())) return false;
			// Allow up to 1 day ahead for timezone differences, reject far future dates
			const maxAllowed = Date.now() + 24 * 60 * 60 * 1000;
			return parsed.getTime() <= maxAllowed;
		}, 'Report date cannot be in the future'),
	remarks: z
		.string()
		.trim()
		.max(1000, 'Remarks must not exceed 1000 characters')
		.optional()
		.default(''),
	bookingId: z
		.union([z.string().uuid('Invalid booking ID'), z.literal(''), z.null()])
		.optional()
		.transform((val) => (val && val.length > 0 ? val : null))
});

export type UploadReportMetadata = z.infer<typeof uploadReportMetadataSchema>;

/**
 * Checks whether the byte buffer starts with the `%PDF-` signature
 * (allowing optional UTF-8 BOM or leading ASCII whitespace).
 */
export function hasPdfMagicSignature(bytes: Uint8Array): boolean {
	if (bytes.length < 5) return false;
	let offset = 0;
	// Skip optional UTF-8 BOM
	if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
		offset = 3;
	}
	// Skip up to 16 bytes of leading whitespace
	let skipped = 0;
	while (
		offset < bytes.length &&
		skipped < 16 &&
		(bytes[offset] === 0x20 ||
			bytes[offset] === 0x09 ||
			bytes[offset] === 0x0a ||
			bytes[offset] === 0x0d)
	) {
		offset++;
		skipped++;
	}
	if (offset + 5 > bytes.length) return false;
	// %PDF-
	return (
		bytes[offset] === 0x25 &&
		bytes[offset + 1] === 0x50 &&
		bytes[offset + 2] === 0x44 &&
		bytes[offset + 3] === 0x46 &&
		bytes[offset + 4] === 0x2d
	);
}

export interface PdfValidationResult {
	ok: true;
	fileName: string;
	fileSize: number;
	fileHash: string;
}

export interface PdfValidationError {
	ok: false;
	status: number;
	error: string;
}

/**
 * Strictly validate an uploaded PDF file on the server:
 * 1. Non-empty and <= 10 MB
 * 2. `.pdf` extension and `application/pdf` MIME type
 * 3. `%PDF-` magic header bytes
 * 4. Valid parseable PDF structure via pdf-lib
 */
export async function validatePdfUpload(
	file: File,
	bytes: Uint8Array
): Promise<PdfValidationResult | PdfValidationError> {
	const rawName = (file.name || '').trim();
	const safeName = rawName.replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 140) || 'report.pdf';

	if (!rawName.toLowerCase().endsWith('.pdf')) {
		return { ok: false, status: 400, error: 'Only .pdf files are allowed.' };
	}

	const mime = (file.type || '').toLowerCase();
	if (mime && mime !== 'application/pdf' && mime !== 'application/x-pdf') {
		return {
			ok: false,
			status: 400,
			error: 'Invalid MIME type. Uploaded file must be a valid PDF (application/pdf).'
		};
	}

	if (bytes.byteLength === 0) {
		return { ok: false, status: 400, error: 'Uploaded PDF file is empty.' };
	}

	if (bytes.byteLength > MAX_REPORT_FILE_SIZE) {
		return {
			ok: false,
			status: 413,
			error: 'PDF file exceeds the maximum allowed size of 10 MB.'
		};
	}

	if (!hasPdfMagicSignature(bytes)) {
		return {
			ok: false,
			status: 400,
			error: 'File signature check failed. The file is not a genuine PDF document.'
		};
	}

	try {
		const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
		if (doc.getPageCount() < 1) {
			return { ok: false, status: 400, error: 'PDF document contains no pages.' };
		}
	} catch {
		return {
			ok: false,
			status: 400,
			error: 'Uploaded file is corrupted or not a valid PDF structure.'
		};
	}

	const fileHash = computeSha256Hex(bytes);

	return {
		ok: true,
		fileName: safeName,
		fileSize: bytes.byteLength,
		fileHash
	};
}

export function computeSha256Hex(bytes: Uint8Array): string {
	return createHash('sha256').update(bytes).digest('hex');
}

export function isUuid(value: string): boolean {
	return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
