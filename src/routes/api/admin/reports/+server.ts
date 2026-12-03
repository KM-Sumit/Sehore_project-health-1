import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { reports, testBookings, tests, users } from '$lib/server/db/schema';
import { and, desc, eq, gte, ilike, lte, or, sql } from 'drizzle-orm';
import {
	uploadPrivateReportFile,
	deletePrivateReportFile,
	type StorageProvider
} from '$lib/server/storage';
import {
	MAX_REPORT_FILE_SIZE,
	uploadReportMetadataSchema,
	validatePdfUpload
} from '$lib/server/reports/validation';
import { requireAdminJson } from '$lib/server/auth/guards';
import type { RequestHandler } from './$types';

const MAX_MULTIPART_BYTES = MAX_REPORT_FILE_SIZE + 1024 * 1024; // PDF + form fields

export const GET: RequestHandler = async ({ locals, url }) => {
	const denied = requireAdminJson(locals.user);
	if (denied) return denied;

	const q = (url.searchParams.get('q') || '').trim();
	const testName = (url.searchParams.get('testName') || '').trim();
	const dateFrom = (url.searchParams.get('dateFrom') || '').trim();
	const dateTo = (url.searchParams.get('dateTo') || '').trim();

	try {
		const conditions = [];

		if (q) {
			const pattern = `%${q}%`;
			conditions.push(
				or(
					ilike(users.name, pattern),
					ilike(users.email, pattern),
					ilike(users.phone, pattern),
					ilike(reports.reportTitle, pattern),
					ilike(reports.testName, pattern),
					sql`${users.id}::text ilike ${pattern}`,
					sql`${reports.id}::text ilike ${pattern}`
				)
			);
		}

		if (testName) {
			conditions.push(ilike(reports.testName, `%${testName}%`));
		}
		if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
			conditions.push(gte(reports.reportDate, dateFrom));
		}
		if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
			conditions.push(lte(reports.reportDate, dateTo));
		}

		const rows = await db
			.select({
				id: reports.id,
				userId: reports.userId,
				bookingId: reports.bookingId,
				reportTitle: reports.reportTitle,
				testName: reports.testName,
				reportDate: reports.reportDate,
				remarks: reports.remarks,
				resultSummary: reports.resultSummary,
				originalFileName: reports.originalFileName,
				fileSize: reports.fileSize,
				uploadedAt: reports.uploadedAt,
				patientName: users.name,
				patientEmail: users.email,
				patientPhone: users.phone
			})
			.from(reports)
			.innerJoin(users, eq(reports.userId, users.id))
			.where(conditions.length > 0 ? and(...conditions) : undefined)
			.orderBy(desc(reports.uploadedAt))
			.limit(100);

		return json({ reports: rows });
	} catch (err) {
		console.error('Admin reports list error:', err);
		return json({ error: 'Failed to load uploaded reports' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request, locals }) => {
	const denied = requireAdminJson(locals.user);
	if (denied) return denied;
	const adminUser = locals.user!;

	const contentLengthHeader = request.headers.get('content-length');
	if (contentLengthHeader) {
		const contentLength = Number(contentLengthHeader);
		if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BYTES) {
			return json(
				{ error: 'PDF file exceeds the maximum allowed size of 10 MB.' },
				{ status: 413 }
			);
		}
	}

	let formData: FormData;
	try {
		formData = await request.formData();
	} catch {
		return json({ error: 'Invalid multipart form payload' }, { status: 400 });
	}

	const metadataParsed = uploadReportMetadataSchema.safeParse({
		patientId: String(formData.get('patientId') || ''),
		reportTitle: String(formData.get('reportTitle') || ''),
		testName: String(formData.get('testName') || ''),
		reportDate: String(formData.get('reportDate') || ''),
		remarks: String(formData.get('remarks') || ''),
		bookingId: formData.get('bookingId') ? String(formData.get('bookingId')) : null
	});

	if (!metadataParsed.success) {
		const fieldErrors = metadataParsed.error.flatten().fieldErrors;
		const firstError = Object.values(fieldErrors)[0]?.[0] || 'Invalid report details';
		return json({ error: firstError }, { status: 400 });
	}

	const meta = metadataParsed.data;
	const fileEntry = formData.get('file');
	if (!(fileEntry instanceof File)) {
		return json({ error: 'Please attach a PDF report file.' }, { status: 400 });
	}

	const bytes = new Uint8Array(await fileEntry.arrayBuffer());
	const pdfCheck = await validatePdfUpload(fileEntry, bytes);
	if (!pdfCheck.ok) {
		return json({ error: pdfCheck.error }, { status: pdfCheck.status });
	}

	// Verify target patient exists in DB (never trust arbitrary frontend patient IDs)
	let patient: { id: string; name: string; email: string; phone: string | null } | undefined;
	try {
		const [foundPatient] = await db
			.select({
				id: users.id,
				name: users.name,
				email: users.email,
				phone: users.phone
			})
			.from(users)
			.where(and(eq(users.id, meta.patientId), eq(users.role, 'user')))
			.limit(1);
		patient = foundPatient;
	} catch (err) {
		console.error('Patient lookup failed during report upload:', err);
		return json({ error: 'Database unavailable while verifying patient' }, { status: 500 });
	}

	if (!patient) {
		return json(
			{ error: 'Selected patient account does not exist. Reports can only be uploaded for registered patients.' },
			{ status: 404 }
		);
	}

	// If bookingId is supplied, verify it belongs to this patient
	if (meta.bookingId) {
		const [booking] = await db
			.select({ id: testBookings.id, userId: testBookings.userId })
			.from(testBookings)
			.where(eq(testBookings.id, meta.bookingId))
			.limit(1);

		if (!booking || booking.userId !== patient.id) {
			return json(
				{ error: 'Selected booking does not belong to the selected patient.' },
				{ status: 400 }
			);
		}
	}

	// Check optional test match in catalog for relational linking
	let matchedTestId: string | null = null;
	try {
		const [matchedTest] = await db
			.select({ id: tests.id })
			.from(tests)
			.where(ilike(tests.name, meta.testName))
			.limit(1);
		if (matchedTest) matchedTestId = matchedTest.id;
	} catch {
		// Non-critical optional catalog link
	}

	// Duplicate protection: same patient + same file hash OR same (title, testName, reportDate)
	try {
		const [duplicate] = await db
			.select({ id: reports.id })
			.from(reports)
			.where(
				and(
					eq(reports.userId, patient.id),
					or(
						eq(reports.fileHash, pdfCheck.fileHash),
						and(
							sql`lower(trim(coalesce(${reports.reportTitle}, ''))) = ${meta.reportTitle.toLowerCase()}`,
							sql`lower(trim(coalesce(${reports.testName}, ''))) = ${meta.testName.toLowerCase()}`,
							eq(reports.reportDate, meta.reportDate)
						)
					)
				)
			)
			.limit(1);

		if (duplicate) {
			return json(
				{
					error:
						'Duplicate report detected: this PDF or an identical report title, test, and date already exists for this patient.'
				},
				{ status: 409 }
			);
		}
	} catch (err) {
		console.error('Duplicate report check failed:', err);
		return json({ error: 'Database error checking existing reports' }, { status: 500 });
	}

	// Resolve admin uploader ID only if present as a DB user row (env-only admin login won't fail FK)
	let uploadedByUserId: string | null = null;
	try {
		const [dbAdmin] = await db
			.select({ id: users.id })
			.from(users)
			.where(eq(users.id, adminUser.id))
			.limit(1);
		if (dbAdmin) uploadedByUserId = dbAdmin.id;
	} catch {
		uploadedByUserId = null;
	}

	// Upload PDF to private storage (never static/uploads)
	let stored: { storageKey: string; storageProvider: StorageProvider; fileUrl: string };
	try {
		stored = await uploadPrivateReportFile(patient.id, bytes);
	} catch (err) {
		console.error('Private report storage upload failed:', err);
		return json(
			{ error: 'Failed to store PDF file securely. Please check storage configuration.' },
			{ status: 500 }
		);
	}

	// Insert metadata row; roll back stored file if DB write fails
	try {
		const [inserted] = await db
			.insert(reports)
			.values({
				userId: patient.id,
				bookingId: meta.bookingId,
				testId: matchedTestId,
				reportTitle: meta.reportTitle,
				testName: meta.testName,
				reportDate: meta.reportDate,
				remarks: meta.remarks || null,
				resultSummary: meta.remarks || null,
				fileUrl: stored.fileUrl,
				storageKey: stored.storageKey,
				storageProvider: stored.storageProvider,
				originalFileName: pdfCheck.fileName,
				fileSize: pdfCheck.fileSize,
				fileHash: pdfCheck.fileHash,
				uploadedBy: uploadedByUserId
			})
			.returning({
				id: reports.id,
				userId: reports.userId,
				bookingId: reports.bookingId,
				reportTitle: reports.reportTitle,
				testName: reports.testName,
				reportDate: reports.reportDate,
				remarks: reports.remarks,
				originalFileName: reports.originalFileName,
				fileSize: reports.fileSize,
				uploadedAt: reports.uploadedAt
			});

		console.info(
			`[AUDIT] Admin (${adminUser.email}) uploaded report ${inserted.id} for patient ${patient.id}`
		);

		return json(
			{
				success: true,
				report: {
					...inserted,
					patientName: patient.name,
					patientEmail: patient.email,
					patientPhone: patient.phone
				}
			},
			{ status: 201 }
		);
	} catch (err) {
		console.error('Report DB insert failed, rolling back stored file:', err);
		await deletePrivateReportFile(stored.storageKey, stored.storageProvider).catch((cleanupErr) =>
			console.warn('Rollback file cleanup failed:', cleanupErr)
		);
		const message = err instanceof Error ? err.message : '';
		if (message.includes('idx_reports_user_file_hash_unique') || message.includes('duplicate key')) {
			return json(
				{
					error:
						'Duplicate report detected: this PDF or an identical report title, test, and date already exists for this patient.'
				},
				{ status: 409 }
			);
		}
		return json({ error: 'Failed to save report metadata to database' }, { status: 500 });
	}
};
