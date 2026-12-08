import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { DATABASE_URL } from '$app/env/private';

type Database = ReturnType<typeof createDatabase>;

let database: Database | undefined;

/**
 * Resolve the connection string at runtime — never at module load. This keeps
 * `vite build` and SvelteKit's route analysis from requiring DATABASE_URL.
 */
function getDatabaseUrl(): string {
	const connectionString = DATABASE_URL || process.env.DATABASE_URL;

	if (!connectionString) {
		throw new Error(
			'DATABASE_URL is required to use the database. Set it in the production environment before starting the server.'
		);
	}

	return connectionString;
}

function createDatabase() {
	const connectionString = getDatabaseUrl();

	// Neon's pooled endpoint (PgBouncer, transaction mode) does not support
	// prepared statements. Keep them enabled for direct/local connections.
	const isPooled = connectionString.includes('-pooler');

	const client = postgres(connectionString, {
		max: 10,
		idle_timeout: 20,
		// Neon compute can cold-start; 5s is too tight for the first connection.
		connect_timeout: 30,
		prepare: !isPooled,
		onnotice: () => {}
	});

	return drizzle(client, { schema });
}

/**
 * Create (or reuse) the Drizzle client on first access. No client, socket, or
 * environment validation happens during build or route analysis.
 */
export function getDb(): Database {
	if (!database) {
		database = createDatabase();
	}

	return database;
}

/**
 * Lazy stand-in for the Drizzle client. It forwards every property access to
 * the real client, which is created the first time the database is used.
 */
export const db: Database = new Proxy({} as Database, {
	get(_target, property) {
		const instance = getDb();
		const value = Reflect.get(instance, property, instance);

		return typeof value === 'function' ? value.bind(instance) : value;
	}
});
