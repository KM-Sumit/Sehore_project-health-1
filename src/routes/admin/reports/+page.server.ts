import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { reports, tests, users } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';
import { MOCK_TESTS } from '$lib/server/mockData';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user || locals.user.role !== 'admin') {
		throw redirect(303, '/admin/login?redirectTo=/admin/reports');
	}

	let initialPatients: Array<{
		id: string;
		name: string;
		email: string;
		phone: string | null;
		createdAt: Date;
	}> = [];

	let initialReports: Array<{
		id: string;
		userId: string | null;
		bookingId: string | null;
		reportTitle: string | null;
		testName: string | null;
		reportDate: string | null;
		remarks: string | null;
		resultSummary: string | null;
		originalFileName: string | null;
		fileSize: number | null;
		uploadedAt: Date;
		patientName: string;
		patientEmail: string;
		patientPhone: string | null;
	}> = [];

	let testNames: string[] = MOCK_TESTS.filter((t) => t.isActive).map((t) => t.name);
	let dbAvailable = true;

	try {
		initialPatients = await db
			.select({
				id: users.id,
				name: users.name,
				email: users.email,
				phone: users.phone,
				createdAt: users.createdAt
			})
			.from(users)
			.where(eq(users.role, 'user'))
			.orderBy(desc(users.createdAt))
			.limit(25);

		initialReports = await db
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
			.orderBy(desc(reports.uploadedAt))
			.limit(100);

		const dbTests = await db
			.select({ name: tests.name })
			.from(tests)
			.where(eq(tests.isActive, true));
		if (dbTests.length > 0) {
			testNames = Array.from(new Set([...dbTests.map((t) => t.name), ...testNames]));
		}
	} catch (err) {
		dbAvailable = false;
		console.warn('Admin reports load DB error:', err);
	}

	return {
		initialPatients,
		initialReports,
		testNames,
		dbAvailable
	};
};
