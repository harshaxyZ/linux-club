import type { IncrementalCache } from '@opennextjs/aws/types/overrides';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

/**
 * The stock static-assets incremental cache is read-only: its set() and
 * delete() do nothing except call logger.error() on every invocation. This app
 * is fully dynamic (every page that reads applicant data is force-dynamic, no
 * ISR / revalidateTag / revalidatePath), yet Next still calls set() after
 * rendering routes it considers cacheable (robots, sitemap, the not-found
 * route). On Workers that produced a "StaticAssetsIncrementalCache: Failed to
 * set to read-only cache" error log plus the error-formatting work on those
 * requests, confirmed in `wrangler tail`.
 *
 * This override keeps the real read path (so the few prerendered routes are
 * still served from assets) and turns the writes into true no-ops: no log, no
 * work. If ISR is ever added, switch to the R2 incremental cache instead (see
 * open-next.config.ts), do not extend this.
 */
const silentStaticAssetsCache: IncrementalCache = {
  name: 'silent-cf-static-assets-incremental-cache',
  get: staticAssetsIncrementalCache.get.bind(staticAssetsIncrementalCache),
  async set() {
    // Intentional no-op: the static-assets cache is read-only by design.
  },
  async delete() {
    // Intentional no-op: nothing to delete from a read-only cache.
  },
};

export default silentStaticAssetsCache;
