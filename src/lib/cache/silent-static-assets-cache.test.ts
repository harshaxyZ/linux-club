import { describe, expect, it, vi, beforeEach } from 'vitest';

// The real override reaches for the Cloudflare worker runtime (getCloudflareContext,
// env.ASSETS) on import/use, which does not exist under Vitest. Mock it to a
// known get() so the test asserts our wrapper's behaviour, not OpenNext's.
// vi.hoisted lets the mock fn exist before the hoisted vi.mock factory runs.
const { underlyingGet } = vi.hoisted(() => ({
  underlyingGet: vi.fn(async () => ({ value: { ok: true }, lastModified: 123 })),
}));
vi.mock('@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache', () => ({
  default: {
    name: 'cf-static-assets-incremental-cache',
    get: underlyingGet,
    set: vi.fn(async () => {
      throw new Error('read-only set should never be called by our wrapper path');
    }),
    delete: vi.fn(async () => {
      throw new Error('read-only delete should never be called by our wrapper path');
    }),
  },
}));

import silentCache from './silent-static-assets-cache';

describe('silentStaticAssetsCache', () => {
  beforeEach(() => {
    underlyingGet.mockClear();
  });

  it('delegates get() to the underlying read-only static-assets cache', async () => {
    const result = await silentCache.get('/some/key', 'cache');
    expect(underlyingGet).toHaveBeenCalledWith('/some/key', 'cache');
    expect(result).toEqual({ value: { ok: true }, lastModified: 123 });
  });

  it('set() is a silent no-op: resolves undefined and never throws', async () => {
    // The stock cache logs an error on every set(); the whole point of this
    // wrapper is that set() does nothing at all on a fully dynamic app.
    await expect(silentCache.set('/k', { any: 'value' } as never, 'cache')).resolves.toBeUndefined();
  });

  it('delete() is a silent no-op: resolves undefined and never throws', async () => {
    await expect(silentCache.delete('/k')).resolves.toBeUndefined();
  });
});
