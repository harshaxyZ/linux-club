import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import silentStaticAssetsCache from './src/lib/cache/silent-static-assets-cache';

/**
 * Every page that reads applicant data is `force-dynamic` and the app uses no
 * ISR, revalidateTag or revalidatePath, so the read-only static-assets cache is
 * enough: it serves the few prerendered routes (not-found, robots, sitemap) and
 * needs no R2 bucket, queue or tag cache. The silent variant keeps that read
 * path but no-ops the writes, which otherwise logged an error and did
 * formatting work on every dynamic route render. If ISR is ever added, switch
 * to the R2 incremental cache at https://opennext.js.org/cloudflare/caching.
 */
const config = defineCloudflareConfig({
  incrementalCache: silentStaticAssetsCache,
});

// Minify the server bundle. The 1102 "exceeded resources" errors are isolate
// startup/memory pressure under concurrency bursts, not a CPU timeout: a fresh
// V8 isolate has to parse the whole server bundle before it can serve its first
// request, and an empty /api/settings response was measured at 169ms CPU (pure
// startup cost). Minifying shrinks what every cold isolate parses, so more
// requests share an isolate before the 128MB ceiling is hit. See AGENTS.md
// "Cloudflare Workers constraints".
config.default.minify = true;

export default config;
