import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { reports } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { deletePrivateReportFile, type StorageProvider } from '$lib/server/storage';
import { isUuid } from '$lib/server/reports/validation';
import { requireAdminJson } from '$lib/server/auth/guards';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ params, locals }) => {
	const denied = requireAdminJson(locals.user);
	if (denied) return denied;
	const adminUser = locals.user!;

	const reportId = (params.reportId || '').trim();
	if (!isUuid(reportId)) {
		return json({ error: 'Invalid report ID' }, { status: 400 });
	}

	try {
		const [deleted] = await db
			.delete(reports)
			.where(eq(reports.id, reportId))
			.returning({
				id: reports.id,
				userId: reports.userId,
				reportTitle: reports.reportTitle,
				storageKey: reports.storageKey,
				storageProvider: reports.storageProvider
			});

		if (!deleted) {
			return json({ error: 'Report not found' }, { status: 404 });
		}

		if (deleted.storageKey) {
			const provider: StorageProvider = deleted.storageProvider === 'r2' ? 'r2' : 'local';
			await deletePrivateReportFile(deleted.storageKey, provider).catch((err) => {
				console.warn(`Storage cleanup warning for deleted report ${deleted.id}:`, err);
			});
		}

		console.info(
			`[AUDIT] Admin (${adminUser.email}) deleted report ${deleted.id} (patient ${deleted.userId})`
		);

		return json({ success: true, deletedId: deleted.id });
	} catch (err) {
		console.error('Delete report error:', err);
		return json({ error: 'Failed to delete report' }, { status: 500 });
	}
};
