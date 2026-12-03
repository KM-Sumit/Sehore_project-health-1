import { generatePdfReport } from '$lib/server/pdf';
import { db } from '$lib/server/db';
import { reports, testBookings, testBookingItems, tests, users } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { adminStore } from '$lib/server/adminStore';
import { readPrivateReportFile, type StorageProvider } from '$lib/server/storage';
import { isUuid } from '$lib/server/reports/validation';
import { canAccessPatientReport } from '$lib/server/auth/guards';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, locals, url }) => {
	if (!locals.user) {
		return new Response(JSON.stringify({ error: 'Unauthorized' }), {
			status: 401,
			headers: { 'content-type': 'application/json' }
		});
	}

	const idParam = (params.bookingId || '').trim();
	if (!idParam) {
		return new Response(JSON.stringify({ error: 'Report or Booking ID required' }), {
			status: 400,
			headers: { 'content-type': 'application/json' }
		});
	}

	const asDownload = url.searchParams.get('download') === '1';

	// 1. Check for an admin-uploaded report PDF matching `reports.id`
	if (isUuid(idParam)) {
		try {
			const [uploadedReport] = await db
				.select()
				.from(reports)
				.where(eq(reports.id, idParam))
				.limit(1);

			if (uploadedReport) {
				if (!canAccessPatientReport(locals.user, uploadedReport.userId)) {
					return new Response(JSON.stringify({ error: 'Forbidden: You cannot access this report' }), {
						status: 403,
						headers: { 'content-type': 'application/json' }
					});
				}

				if (!uploadedReport.storageKey) {
					return new Response(JSON.stringify({ error: 'Report file reference missing' }), {
						status: 404,
						headers: { 'content-type': 'application/json' }
					});
				}

				const provider: StorageProvider =
					uploadedReport.storageProvider === 'r2' ? 'r2' : 'local';
				const pdfBytes = await readPrivateReportFile(uploadedReport.storageKey, provider);
				const safeTitle = (
					uploadedReport.originalFileName ||
					`${uploadedReport.reportTitle || 'Pathology-Report'}.pdf`
				)
					.replace(/[^a-zA-Z0-9._ -]/g, '_')
					.replace(/\s+/g, '-');

				return new Response(Buffer.from(pdfBytes), {
					headers: {
						'Content-Type': 'application/pdf',
						'Content-Disposition': `${asDownload ? 'attachment' : 'inline'}; filename="${safeTitle}"`,
						'Cache-Control': 'private, no-store, no-cache, must-revalidate',
						'X-Content-Type-Options': 'nosniff'
					}
				});
			}
		} catch (err) {
			console.error('Uploaded report streaming failed:', err);
			return new Response(JSON.stringify({ error: 'Failed to retrieve report file' }), {
				status: 500,
				headers: { 'content-type': 'application/json' }
			});
		}
	}

	// 2. Fallback to existing dynamic test booking summary PDF generation
	let reportData: Parameters<typeof generatePdfReport>[0] | null = null;

	try {
		if (isUuid(idParam)) {
			const bookingQuery = db
				.select({
					booking: testBookings,
					user: users
				})
				.from(testBookings)
				.innerJoin(users, eq(testBookings.userId, users.id))
				.where(
					locals.user.role === 'admin'
						? eq(testBookings.id, idParam)
						: and(eq(testBookings.id, idParam), eq(testBookings.userId, locals.user.id))
				);

			const [bookingRow] = await bookingQuery;
			if (bookingRow) {
				const { booking } = bookingRow;
				const items = await db
					.select({
						test: tests,
						item: testBookingItems
					})
					.from(testBookingItems)
					.innerJoin(tests, eq(testBookingItems.testId, tests.id))
					.where(eq(testBookingItems.bookingId, booking.id));

				reportData = {
					bookingId: booking.id,
					patientName: booking.patientName,
					patientAge: booking.patientAge,
					patientGender: booking.patientGender,
					patientPhone: booking.patientPhone,
					collectionDate: String(booking.collectionDate).split('T')[0],
					reportDate: new Date().toISOString().split('T')[0],
					tests: items.map((item) => ({
						name: item.test.name,
						category: item.test.category,
						value: '—',
						unit: '',
						referenceRange: '',
						status: 'Normal' as const
					}))
				};
			}
		}
	} catch (err) {
		console.warn('Report DB lookup fallback to adminStore:', err);
	}

	if (!reportData) {
		const storeBooking = adminStore.getTestBookingById(idParam);
		if (
			storeBooking &&
			(locals.user.role === 'admin' ||
				storeBooking.userId === locals.user.id ||
				(storeBooking.patientEmail &&
					storeBooking.patientEmail.toLowerCase() === locals.user.email.toLowerCase()))
		) {
			reportData = {
				bookingId: storeBooking.id,
				patientName: storeBooking.patientName,
				patientAge: storeBooking.patientAge,
				patientGender: storeBooking.patientGender,
				patientPhone: storeBooking.patientPhone,
				collectionDate: storeBooking.collectionDate,
				reportDate: new Date().toISOString().split('T')[0],
				tests: storeBooking.items.map((item) => ({
					name: item.test.name,
					category: item.test.category,
					value: 'Pending Sample',
					unit: '',
					referenceRange: 'Clinical Range',
					status: 'Normal' as const
				}))
			};
		}
	}

	if (!reportData) {
		return new Response(JSON.stringify({ error: 'Report not found' }), {
			status: 404,
			headers: { 'content-type': 'application/json' }
		});
	}

	const pdfBytes = await generatePdfReport(reportData);

	return new Response(Buffer.from(pdfBytes), {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': `${asDownload ? 'attachment' : 'inline'}; filename="Bloodline-Pathology-Report-${idParam}.pdf"`,
			'Cache-Control': 'private, no-store, no-cache, must-revalidate',
			'X-Content-Type-Options': 'nosniff'
		}
	});
};
