const COMMUNITY_NAMES = ['Mah Meri', 'Semai', 'Temuan', 'Jakun'];
const REQUEST_TIMEOUT_MS = 15_000;

/**
 * Checks that the deployment serves a route as HTML and, for the directory,
 * that server-rendered output contains at least one seeded community.
 */
async function verifyRoute(baseUrl, route) {
  const routeUrl = new URL(route.path, baseUrl);
  const response = await fetch(routeUrl, {
    headers: { accept: 'text/html' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    redirect: 'follow'
  });
  const contentType = response.headers.get('content-type') ?? '';
  const body = await response.text();

  if (!response.ok) {
    throw new Error(`${route.path} returned HTTP ${response.status}.`);
  }

  if (!contentType.toLowerCase().includes('text/html')) {
    throw new Error(`${route.path} did not return an HTML response.`);
  }

  if (route.requiresSeededCommunity) {
    const foundCommunity = COMMUNITY_NAMES.find((name) => body.includes(name));

    if (!foundCommunity) {
      throw new Error(
        `${route.path} did not contain any seeded community name in its server-rendered HTML.`
      );
    }

    return `${route.path} returned HTTP ${response.status} HTML and includes ${foundCommunity}.`;
  }

  return `${route.path} returned HTTP ${response.status} HTML.`;
}

/**
 * Verifies the deployed home page and seeded public community directory.
 */
async function main() {
  const deploymentAddress = process.argv[2] ?? process.env.VERCEL_PREVIEW_URL;

  if (!deploymentAddress) {
    throw new Error(
      'Provide a Preview URL: npm run verify:preview -- https://your-preview-url.vercel.app'
    );
  }

  let baseUrl;

  try {
    baseUrl = new URL(deploymentAddress);
  } catch {
    throw new Error('The Preview URL must be a valid absolute URL.');
  }

  if (baseUrl.protocol !== 'https:' && baseUrl.protocol !== 'http:') {
    throw new Error('The Preview URL must use HTTP or HTTPS.');
  }

  const routes = [
    { path: '/', requiresSeededCommunity: false },
    { path: '/communities', requiresSeededCommunity: true }
  ];
  const failures = [];

  for (const route of routes) {
    try {
      const result = await verifyRoute(baseUrl, route);
      process.stdout.write(`PASS ${result}\n`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown request error.';
      failures.push(`${route.path}: ${message}`);
      process.stderr.write(`FAIL ${route.path}: ${message}\n`);
    }
  }

  if (failures.length > 0) {
    process.exitCode = 1;
    process.stderr.write(
      `\nPreview verification failed for ${failures.length} route(s).\n`
    );
    return;
  }

  process.stdout.write('\nPreview verification passed for both public routes.\n');
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : 'Unknown verification error.';
  process.stderr.write(`Preview verification could not run: ${message}\n`);
  process.exitCode = 1;
});
