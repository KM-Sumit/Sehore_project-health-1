import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { testBookings, users } from '$lib/server/db/schema';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { isUuid } from '$lib/server/reports/validation';
import { requireAdminJson } from '$lib/server/auth/guards';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
	const denied = requireAdminJson(locals.user);
	if (denied) return denied;

	const patientIdParam = (url.searchParams.get('patientId') || '').trim();
	if (patientIdParam) {
		if (!isUuid(patientIdParam)) {
			return json({ error: 'Invalid patient ID' }, { status: 400 });
		}
		try {
			const [patient] = await db
				.select({
					id: users.id,
					name: users.name,
					email: users.email,
					phone: users.phone,
					createdAt: users.createdAt
				})
				.from(users)
				.where(and(eq(users.id, patientIdParam), eq(users.role, 'user')))
				.limit(1);

			if (!patient) {
				return json({ error: 'Patient not found' }, { status: 404 });
			}

			const bookings = await db.query.testBookings.findMany({
				where: eq(testBookings.userId, patient.id),
				with: {
					items: {
						with: {
							test: {
								columns: { id: true, name: true, category: true }
							}
						}
					}
				},
				orderBy: desc(testBookings.createdAt),
				limit: 20
			});

			return json({
				patient,
				bookings: bookings.map((b) => ({
					id: b.id,
					collectionDate: b.collectionDate,
					collectionSlot: b.collectionSlot,
					status: b.status,
					tests: b.items.map((i) => ({ id: i.test.id, name: i.test.name }))
				}))
			});
		} catch (err) {
			console.error('Admin patient detail lookup error:', err);
			return json({ error: 'Failed to load patient details' }, { status: 500 });
		}
	}

	const q = (url.searchParams.get('q') || '').trim();

	try {
		const conditions = [eq(users.role, 'user')];
		if (q.length > 0) {
			const pattern = `%${q}%`;
			conditions.push(
				or(
					ilike(users.name, pattern),
					ilike(users.email, pattern),
					ilike(users.phone, pattern),
					sql`${users.id}::text ilike ${pattern}`
				)!
			);
		}

		const patients = await db
			.select({
				id: users.id,
				name: users.name,
				email: users.email,
				phone: users.phone,
				createdAt: users.createdAt
			})
			.from(users)
			.where(and(...conditions))
			.orderBy(desc(users.createdAt))
			.limit(25);

		return json({ patients });
	} catch (err) {
		console.error('Admin patient search error:', err);
		return json({ error: 'Failed to search patients' }, { status: 500 });
	}
};
