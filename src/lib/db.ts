import { drizzle } from 'drizzle-orm/node-postgres';
import pkg from 'pg';
const { Pool } = pkg;
import * as schema from './schema';
import { env } from './env';

// PostgreSQL connection configuration
const pool = new Pool({
	host: env.POSTGRES_HOST,
	port: parseInt(env.POSTGRES_PORT),
	database: env.POSTGRES_DB,
	user: env.POSTGRES_USER,
	password: env.POSTGRES_PASSWORD,
	ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

export const db = drizzle(pool, { schema });
export default db;