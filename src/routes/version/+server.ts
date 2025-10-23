import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import pkg from '../../../package.json';

export const GET: RequestHandler = async () => {
    return json({
        name: pkg.name,
        version: pkg.version,
        timestamp: new Date().toISOString()
    });
};


