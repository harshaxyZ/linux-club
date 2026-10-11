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

// NOTE: do NOT set `config.default.minify = true` here. It defeats OpenNext's
// build-time patch that rewrites Next's `loadInstrumentationModule` to a no-op
// (the patch matches the un-minified function; minify renames it, so the patch
// misses and the original throwing implementation ships). Without that patch
// the bundled worker throws "Failed to prepare server: An error occurred while
// loading the instrumentation hook" on every request and the whole site 500s.
// This took production down (version 5f54e956, 2026-10-11) and was rolled back.
// The per-request win from minify was marginal (handler.mjs 6.30 -> 6.07MB);
// the real savings come from the lighter middleware matcher and lazy imports.
// See opennextjs-cloudflare#171.

export default config;
