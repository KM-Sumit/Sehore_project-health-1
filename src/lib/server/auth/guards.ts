import { json } from '@sveltejs/kit';

export function getAdminApiError(
	user: App.Locals['user']
): { status: 401 | 403; error: string } | null {
	if (!user) {
		return { status: 401, error: 'Unauthorized' };
	}
	if (user.role !== 'admin') {
		return { status: 403, error: 'Forbidden: Admin access required' };
	}
	return null;
}

export function requireAdminJson(user: App.Locals['user']) {
	const error = getAdminApiError(user);
	if (!error) return null;
	return json({ error: error.error }, { status: error.status });
}

export function canAccessPatientReport(
	user: App.Locals['user'],
	reportUserId: string | null | undefined
): boolean {
	if (!user) return false;
	if (user.role === 'admin') return true;
	return Boolean(reportUserId) && reportUserId === user.id;
}
