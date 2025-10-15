import type { RequestHandler } from './$types';
import { db } from '$lib/db';
import { documents } from '$lib/schema';
import { eq } from 'drizzle-orm';
import { error } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ params, url, locals }) => {
    // Auth required
    const session = await locals.auth();
    if (!session?.user?.id) {
        throw error(401, 'Authentication required');
    }

    const id = params.id;
    if (!id) throw error(400, 'Document ID required');

    // Load document and verify ownership
    const rows = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
    if (rows.length === 0) throw error(404, 'Document not found');
    const doc = rows[0] as any;
    if (doc.userId !== session.user.id) throw error(403, 'Access denied');

    const download = url.searchParams.get('download') === '1';
    const content: string = doc.content ?? '';

    const headers: Record<string, string> = {
        'Content-Type': 'text/plain; charset=utf-8'
    };
    if (download) {
        headers['Content-Disposition'] = `attachment; filename="${encodeURIComponent(doc.fileName)}"`;
    }

    return new Response(content, { headers });
};


