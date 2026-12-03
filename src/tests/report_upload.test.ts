import { describe, expect, it } from 'bun:test';
import { PDFDocument } from 'pdf-lib';

import {
	MAX_REPORT_FILE_SIZE,
	hasPdfMagicSignature,
	uploadReportMetadataSchema,
	validatePdfUpload
} from '../lib/server/reports/validation';
import {
	uploadPrivateReportFile,
	readPrivateReportFile,
	deletePrivateReportFile
} from '../lib/server/storage';
import { canAccessPatientReport, getAdminApiError } from '../lib/server/auth/guards';

async function createMinimalPdfBytes(label = 'Test Pathology Report'): Promise<Uint8Array> {
	const doc = await PDFDocument.create();
	const page = doc.addPage([400, 400]);
	page.drawText(label, { x: 40, y: 340, size: 14 });
	return await doc.save();
}

describe('Admin Report Upload Validation & Private Storage', () => {
	it('accepts a genuine PDF upload with valid metadata', async () => {
		const bytes = await createMinimalPdfBytes('CBC Test Result');
		const file = new File([Buffer.from(bytes)], 'cbc-report.pdf', { type: 'application/pdf' });
		const res = await validatePdfUpload(file, bytes);
		expect(res.ok).toBe(true);
		if (res.ok) {
			expect(res.fileSize).toBe(bytes.byteLength);
			expect(res.fileHash).toHaveLength(64);
		}
	});

	it('rejects non-PDF files and spoofed .pdf files without PDF magic bytes/structure', async () => {
		const fakeBytes = new TextEncoder().encode('<script>alert(1)</script>');
		const badExtFile = new File([Buffer.from(fakeBytes)], 'script.html', { type: 'text/html' });
		const r1 = await validatePdfUpload(badExtFile, fakeBytes);
		expect(r1.ok).toBe(false);

		const spoofedFile = new File([Buffer.from(fakeBytes)], 'fake.pdf', { type: 'application/pdf' });
		const r2 = await validatePdfUpload(spoofedFile, fakeBytes);
		expect(r2.ok).toBe(false);
		expect(hasPdfMagicSignature(fakeBytes)).toBe(false);

		// Magic bytes present, but invalid PDF structure
		const partialMagic = new TextEncoder().encode('%PDF-1.7\nNOT_A_REAL_PDF_BODY');
		const spoofedStruct = new File([Buffer.from(partialMagic)], 'corrupt.pdf', {
			type: 'application/pdf'
		});
		const r3 = await validatePdfUpload(spoofedStruct, partialMagic);
		expect(r3.ok).toBe(false);
	});

	it('rejects oversized PDFs (> 10 MB)', async () => {
		const oversized = new Uint8Array(MAX_REPORT_FILE_SIZE + 10);
		oversized.set(new TextEncoder().encode('%PDF-1.4\n'), 0);
		const bigFile = new File([Buffer.from(oversized)], 'huge.pdf', { type: 'application/pdf' });
		const res = await validatePdfUpload(bigFile, oversized);
		expect(res.ok).toBe(false);
		if (!res.ok) {
			expect(res.status).toBe(413);
		}
	});

	it('validates report metadata schema strictly', () => {
		const valid = uploadReportMetadataSchema.safeParse({
			patientId: '11111111-1111-4111-8111-111111111111',
			reportTitle: 'CBC Report',
			testName: 'Complete Blood Count (CBC)',
			reportDate: '2026-11-20',
			remarks: 'All values normal'
		});
		expect(valid.success).toBe(true);

		const futureDate = uploadReportMetadataSchema.safeParse({
			patientId: '11111111-1111-4111-8111-111111111111',
			reportTitle: 'CBC Report',
			testName: 'CBC',
			reportDate: '2099-01-01'
		});
		expect(futureDate.success).toBe(false);

		const invalidPatient = uploadReportMetadataSchema.safeParse({
			patientId: 'not-a-uuid',
			reportTitle: 'CBC Report',
			testName: 'CBC',
			reportDate: '2026-11-20'
		});
		expect(invalidPatient.success).toBe(false);
	});

	it('stores, reads, deletes private PDFs outside static/ and rejects traversal', async () => {
		const bytes = await createMinimalPdfBytes('Private Storage Test');
		const stored = await uploadPrivateReportFile('test-patient-unit', bytes);
		expect(stored.fileUrl.startsWith('private://')).toBe(true);
		expect(stored.storageKey.startsWith('reports/test-patient-unit/')).toBe(true);

		const readBack = await readPrivateReportFile(stored.storageKey, stored.storageProvider);
		expect(readBack.byteLength).toBe(bytes.byteLength);

		await expect(readPrivateReportFile('../../etc/passwd', 'local')).rejects.toThrow();

		await deletePrivateReportFile(stored.storageKey, stored.storageProvider);
		await expect(readPrivateReportFile(stored.storageKey, stored.storageProvider)).rejects.toThrow();
	});

	it('rejects unauthorized and non-admin users from report upload APIs', () => {
		expect(getAdminApiError(null)?.status).toBe(401);

		const patient = {
			id: '11111111-1111-4111-8111-111111111111',
			name: 'Patient',
			email: 'patient@example.com',
			phone: '9876543210',
			role: 'user' as const
		};
		expect(getAdminApiError(patient)?.status).toBe(403);

		const admin = { ...patient, role: 'admin' as const, email: 'admin@example.com' };
		expect(getAdminApiError(admin)).toBeNull();
	});

	it('allows only the owning patient or an admin to access a stored report', () => {
		const ownerId = '11111111-1111-4111-8111-111111111111';
		const otherId = '22222222-2222-4222-8222-222222222222';

		expect(canAccessPatientReport(null, ownerId)).toBe(false);
		expect(
			canAccessPatientReport(
				{
					id: otherId,
					name: 'Other',
					email: 'other@example.com',
					phone: null,
					role: 'user'
				},
				ownerId
			)
		).toBe(false);
		expect(
			canAccessPatientReport(
				{
					id: ownerId,
					name: 'Owner',
					email: 'owner@example.com',
					phone: null,
					role: 'user'
				},
				ownerId
			)
		).toBe(true);
		expect(
			canAccessPatientReport(
				{
					id: otherId,
					name: 'Admin',
					email: 'admin@example.com',
					phone: null,
					role: 'admin'
				},
				ownerId
			)
		).toBe(true);
	});
});
