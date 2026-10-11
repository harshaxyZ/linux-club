import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

/**
 * Every page that reads applicant data is `force-dynamic` and the app uses no
 * ISR, revalidateTag or revalidatePath, so the read-only static-assets cache is
 * enough: it serves the few prerendered routes (not-found, robots, sitemap) and
 * needs no R2 bucket, queue or tag cache. If ISR is ever added, switch to the R2
 * incremental cache described at https://opennext.js.org/cloudflare/caching.
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
