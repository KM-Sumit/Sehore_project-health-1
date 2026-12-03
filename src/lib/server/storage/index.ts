import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
	S3Client,
	PutObjectCommand,
	GetObjectCommand,
	DeleteObjectCommand
} from '@aws-sdk/client-s3';

/**
 * Multi-provider file storage supporting private local filesystem storage (outside
 * `static/` so files are never publicly served) and Cloudflare R2 (S3-compatible).
 */

const PRIVATE_STORAGE_DIR = path.resolve(
	process.env.PRIVATE_REPORTS_DIR || '.data/private-reports'
);
const LEGACY_PUBLIC_DIR = path.resolve('static/uploads');

// ── R2 / S3 client (lazy singleton) ──
let s3Client: S3Client | null = null;

function getS3Client(): S3Client | null {
	if (s3Client !== null) return s3Client;
	const endpoint = process.env.R2_ENDPOINT;
	const accessKey = process.env.R2_ACCESS_KEY_ID;
	const secretKey = process.env.R2_SECRET_ACCESS_KEY;

	if (!endpoint || !accessKey || !secretKey) return null;

	s3Client = new S3Client({
		endpoint,
		region: 'auto',
		credentials: {
			accessKeyId: accessKey,
			secretAccessKey: secretKey
		},
		forcePathStyle: true // Required for R2 compatibility
	});
	return s3Client;
}

function getR2Bucket(): string {
	return process.env.R2_BUCKET_NAME || 'bloodline-pathology-reports';
}

function assertSafeStorageKey(storageKey: string): string {
	const normalized = storageKey.replace(/\\/g, '/').replace(/^\/+/, '');
	if (
		!normalized ||
		normalized.includes('..') ||
		path.isAbsolute(normalized) ||
		!/^[a-zA-Z0-9._/-]+$/.test(normalized)
	) {
		throw new Error('Invalid storage key');
	}
	return normalized;
}

function resolvePrivatePath(storageKey: string): string {
	const safeKey = assertSafeStorageKey(storageKey);
	const resolved = path.resolve(PRIVATE_STORAGE_DIR, safeKey);
	const baseWithSep = PRIVATE_STORAGE_DIR.endsWith(path.sep)
		? PRIVATE_STORAGE_DIR
		: PRIVATE_STORAGE_DIR + path.sep;
	if (!resolved.startsWith(baseWithSep)) {
		throw new Error('Storage path traversal rejected');
	}
	return resolved;
}

export type StorageProvider = 'r2' | 'local';

export interface StoredPrivateFile {
	storageKey: string;
	storageProvider: StorageProvider;
	fileUrl: string;
}

/**
 * Store a confidential PDF report in private storage (R2 or server-only local dir).
 * Never exposes public URLs and throws on failure instead of faking success.
 */
export async function uploadPrivateReportFile(
	patientId: string,
	bytes: Buffer | Uint8Array
): Promise<StoredPrivateFile> {
	const safePatientId = patientId.replace(/[^a-zA-Z0-9-]/g, '');
	if (!safePatientId) {
		throw new Error('Invalid patient ID for storage key');
	}

	const storageKey = assertSafeStorageKey(`reports/${safePatientId}/${crypto.randomUUID()}.pdf`);
	const s3 = getS3Client();
	const r2Bucket = getR2Bucket();

	if (s3 && r2Bucket) {
		await s3.send(
			new PutObjectCommand({
				Bucket: r2Bucket,
				Key: storageKey,
				Body: bytes,
				ContentType: 'application/pdf',
				ContentDisposition: 'inline'
			})
		);
		return {
			storageKey,
			storageProvider: 'r2',
			fileUrl: `private://r2/${storageKey}`
		};
	}

	const targetPath = resolvePrivatePath(storageKey);
	await fs.mkdir(path.dirname(targetPath), { recursive: true });
	await fs.writeFile(targetPath, bytes);
	return {
		storageKey,
		storageProvider: 'local',
		fileUrl: `private://local/${storageKey}`
	};
}

/**
 * Read a confidential PDF report from private storage for authorized streaming.
 */
export async function readPrivateReportFile(
	storageKey: string,
	storageProvider: StorageProvider = 'local'
): Promise<Uint8Array> {
	const safeKey = assertSafeStorageKey(storageKey);

	if (storageProvider === 'r2') {
		const s3 = getS3Client();
		if (!s3) {
			throw new Error('R2 storage is not configured');
		}
		const response = await s3.send(
			new GetObjectCommand({
				Bucket: getR2Bucket(),
				Key: safeKey
			})
		);
		if (!response.Body) {
			throw new Error('Report object body is empty');
		}
		return await response.Body.transformToByteArray();
	}

	const targetPath = resolvePrivatePath(safeKey);
	const data = await fs.readFile(targetPath);
	return new Uint8Array(data);
}

/**
 * Delete a report file from private storage (R2 or local private directory).
 */
export async function deletePrivateReportFile(
	storageKey: string,
	storageProvider: StorageProvider = 'local'
): Promise<void> {
	const safeKey = assertSafeStorageKey(storageKey);

	if (storageProvider === 'r2') {
		const s3 = getS3Client();
		if (!s3) {
			throw new Error('R2 storage is not configured');
		}
		await s3.send(
			new DeleteObjectCommand({
				Bucket: getR2Bucket(),
				Key: safeKey
			})
		);
		return;
	}

	const targetPath = resolvePrivatePath(safeKey);
	try {
		await fs.unlink(targetPath);
	} catch (err: unknown) {
		if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') {
			throw err;
		}
	}
}

/**
 * Legacy general upload helper retained for non-confidential assets.
 */
export async function uploadFile(
	fileName: string,
	buffer: Buffer | Uint8Array,
	contentType = 'application/octet-stream'
): Promise<{ url: string; provider: 'r2' | 'local' }> {
	const sanitizedName = `${Date.now()}_${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

	const s3 = getS3Client();
	const r2Bucket = getR2Bucket();

	if (s3 && r2Bucket) {
		await s3.send(
			new PutObjectCommand({
				Bucket: r2Bucket,
				Key: sanitizedName,
				Body: buffer,
				ContentType: contentType
			})
		);

		const r2Endpoint = process.env.R2_ENDPOINT!.replace(/\/$/, '');
		const publicUrl = process.env.R2_PUBLIC_URL || `${r2Endpoint}/${r2Bucket}`;
		return { url: `${publicUrl}/${sanitizedName}`, provider: 'r2' };
	}

	await fs.mkdir(LEGACY_PUBLIC_DIR, { recursive: true });
	const targetPath = path.join(LEGACY_PUBLIC_DIR, sanitizedName);
	await fs.writeFile(targetPath, buffer);
	return {
		url: `/uploads/${sanitizedName}`,
		provider: 'local'
	};
}
