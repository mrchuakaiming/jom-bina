# Vercel deployment

This project is a SvelteKit 3 application using `@sveltejs/adapter-vercel`. The
root `vercel.json` selects the SvelteKit framework, installs from the committed
npm lockfile, and runs the production build. Do not set a custom output
directory: the SvelteKit Vercel adapter creates the platform-specific output.

## Create or link the Vercel project

1. Import the Git repository into Vercel and select the repository containing
   this `package.json` and `vercel.json` as the project root.
2. Use the **SvelteKit** framework preset. The install and build commands are
   already declared in `vercel.json` (`npm ci` and `npm run build`).
3. Use Node.js 26.x (Vercel's current default), 24.x, or 22.x with a patch
   version of at least 22.17. The `engines.node` field in `package.json` records
   the minimum supported version (`>=22.17.0`) so an older runtime is rejected.
4. Enable Git deployments. Set the repository's intended default/release branch
   as the Production Branch; other branches should create Preview deployments.

For a project already created in Vercel, run `vercel link` from the repository
root and select that project. The generated `.vercel/` directory is local-only
and is excluded by `.gitignore`.

## Supabase environment variables

Add both variables below under **Project Settings → Environment Variables**.
They must be present for both the **Preview** and **Production** environments.
Use the values from Supabase **Project Connect** for the corresponding
Supabase project.

| Variable | Value | Preview | Production |
| --- | --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | The Supabase project URL | Preview/demo Supabase URL | Production Supabase URL |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The Supabase publishable (formerly anon) key | Preview/demo publishable key | Production publishable key |

Use a separate Supabase project for Preview and Production so preview changes
and demo writes cannot affect production data. Add the variables to each Vercel
environment separately; do not copy production values into Preview. These two
values are intentionally public and are the only Supabase environment variables
used by the application runtime.

**Never add `SUPABASE_SERVICE_ROLE_KEY` or a database password to a `PUBLIC_`
variable, `vercel.json`, the repository, or browser-exposed configuration.** The
service-role key is not needed by the deployed application. Keep any
administrative database credentials in a restricted local/CI secret store and
use them only for controlled seed or maintenance operations.

Vercel applies environment-variable changes to new deployments, not to
already-created deployments. Redeploy after adding or changing either value.

## Preview deployment and smoke check

After the variables are saved:

1. Push a non-production branch or run `vercel` from the linked project to
   create a Preview deployment.
2. Copy the resulting Preview URL and run:

   ```sh
   npm run verify:preview -- https://your-preview-url.vercel.app
   ```

3. The smoke check requests `/` and `/communities`, verifies that both return
   successful HTML responses, and verifies that the directory server-rendered
   HTML contains at least one seeded community name (`Mah Meri`, `Semai`,
   `Temuan`, or `Jakun`). It exits with a non-zero status if a route is missing,
   fails, or does not expose seeded directory content.
4. Review the Vercel deployment's Function/Build logs for errors as well.

The `/communities` route is introduced by OpenSpec Task 3.1. Until that task is
implemented and the directory has been seeded in the Preview Supabase project,
the directory part of this smoke check is expected to fail. Do not mark Task
1.6 complete until both routes pass against an actual Preview deployment.

To inspect the configured values' presence without printing their contents,
use the Vercel dashboard or run `vercel env ls preview` and
`vercel env ls production` from the linked project. To refresh local Vercel
configuration, use `vercel pull --environment=preview` or
`vercel pull --environment=production`; do not commit the downloaded files.
