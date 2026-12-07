#!/usr/bin/env node
/**
 * Uploads the demo product images into the public-images Storage bucket.
 *
 * Runs as part of the local seed flow (after migrations and seed.sql). It
 * uses a service key, which is reserved for seed/admin scripts and never
 * used by the running application. Object paths start with the owning
 * community UUID, matching the Storage policies and product image_path values.
 *
 * Target project:
 * - Local stack (default): `npm run db:reset` calls this script with no
 *   configuration, and the local Supabase URL and demo service key below are
 *   used.
 * - Hosted project: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the
 *   root .env file (SUPABASE_URL=..., SUPABASE_SERVICE_ROLE_KEY=...) or in
 *   the shell environment before running the script directly. The service
 *   key is a secret: keep it in the gitignored .env or pass it through the
 *   environment only, never commit it.
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

/** Local Supabase stack defaults, used when no environment override is set. */
const LOCAL_SUPABASE_URL = 'http://127.0.0.1:54321';
const LOCAL_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

/**
 * Loads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the root .env file so
 * hosted uploads need no shell environment setup. Values already set in the
 * environment always win over the file.
 */
async function loadEnvFile() {
	const envPath = resolve('.env');
	const content = await readFile(envPath, 'utf8').catch(() => '');

	for (const line of content.split('\n')) {
		const match = /^\s*(SUPABASE_URL|SUPABASE_SERVICE_ROLE_KEY)\s*=\s*(.+?)\s*$/.exec(line);
		if (!match) {
			continue;
		}

		const [, name, rawValue] = match;
		const value = rawValue.replace(/^['"]|['"]$/g, '');
		if (process.env[name] === undefined && value.length > 0) {
			process.env[name] = value;
		}
	}
}

await loadEnvFile();

const SUPABASE_URL = process.env.SUPABASE_URL ?? LOCAL_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? LOCAL_SERVICE_KEY;
const BUCKET = 'public-images';

/** Community UUID to product image mapping. The UUID must match the seed. */
const IMAGES = [
	{
		communityId: '10000000-0000-4000-8000-000000000001',
		fileName: 'mah_meri_demo_image.png',
		objectName: 'mah-meri-mask.png'
	},
	{
		communityId: '10000000-0000-4000-8000-000000000002',
		fileName: 'semai_demo_image.png',
		objectName: 'semai-mat.png'
	},
	{
		communityId: '10000000-0000-4000-8000-000000000004',
		fileName: 'jakun_demo_image.png',
		objectName: 'jakun-basket.png'
	}
];

const uploadUrl = (communityId, objectName) =>
	`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${communityId}/${objectName}`;

async function main() {
	// Announce the target without printing any key material.
	console.log(`Uploading seed images to ${SUPABASE_URL}`);

	for (const image of IMAGES) {
		const filePath = resolve('supabase/seed-assets', image.fileName);
		const fileBuffer = await readFile(filePath);

		// Re-running replaces the previous object, so the script is idempotent.
		const response = await fetch(uploadUrl(image.communityId, image.objectName), {
			method: 'POST',
			headers: {
				apikey: SERVICE_KEY,
				Authorization: `Bearer ${SERVICE_KEY}`,
				'Content-Type': 'image/png',
				'x-upsert': 'true'
			},
			body: fileBuffer
		});

		if (!response.ok) {
			throw new Error(`Failed to upload ${image.fileName}: ${response.status} ${await response.text()}`);
		}

		console.log(`Uploaded ${image.fileName} -> ${BUCKET}/${image.communityId}/${image.objectName}`);
	}
}

main().catch((error) => {
	console.error(error.message);
	process.exitCode = 1;
});
