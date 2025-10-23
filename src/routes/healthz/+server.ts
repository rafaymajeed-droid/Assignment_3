import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/db';
import { sql } from 'drizzle-orm';
import { env } from '$lib/env';

export const GET: RequestHandler = async () => {
    const startedAt = Date.now();
    let dbOk = false;
    let embedOk: boolean | null = null;

    try {
        await db.execute(sql`SELECT 1`);
        dbOk = true;
    } catch {
        dbOk = false;
    }

    // Optional embedding service check (non-fatal)
    try {
        const url = (env.EMBEDDING_API_URL || '').replace(/\/$/, '') + '/health';
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 1500);
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(t);
        embedOk = res.ok;
    } catch {
        embedOk = false;
    }

    return json({
        status: 'ok',
        uptimeMs: Date.now() - startedAt,
        checks: {
            db: dbOk ? 'ok' : 'fail',
            embedApi: embedOk === null ? 'n/a' : embedOk ? 'ok' : 'fail'
        },
        timestamp: new Date().toISOString()
    }, { status: dbOk ? 200 : 503 });
};


