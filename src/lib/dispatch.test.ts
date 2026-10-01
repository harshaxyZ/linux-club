import { describe, expect, it } from 'vitest';
import { rateLimitInMemory } from './rate-limit';
import { channelOrder, type Channel } from './email';

describe('rateLimitInMemory', () => {
  it('allows up to the limit, then refuses within the window', () => {
    const key = `test:${Math.random()}`;
    expect(rateLimitInMemory(key, 2, 60_000)).toBe(true);
    expect(rateLimitInMemory(key, 2, 60_000)).toBe(true);
    expect(rateLimitInMemory(key, 2, 60_000)).toBe(false);
  });

  it('keeps buckets independent', () => {
    const a = `a:${Math.random()}`;
    const b = `b:${Math.random()}`;
    expect(rateLimitInMemory(a, 1, 60_000)).toBe(true);
    expect(rateLimitInMemory(a, 1, 60_000)).toBe(false);
    expect(rateLimitInMemory(b, 1, 60_000)).toBe(true);
  });
});

describe('channelOrder', () => {
  const ch = (id: string, kind: Channel['kind']): Channel => ({ id, kind, send: async () => {} });
  const channels = [ch('resend#1', 'resend'), ch('resend#2', 'resend'), ch('smtp', 'smtp'), ch('brevo', 'brevo')];

  it('rotates through every channel', () => {
    const firsts = new Set<string>();
    for (let i = 0; i < channels.length; i++) {
      const order = channelOrder(channels, null);
      expect(order).toHaveLength(channels.length);
      expect(new Set(order.map((c) => c.id)).size).toBe(channels.length);
      firsts.add(order[0].id);
    }
    expect(firsts.size).toBe(channels.length);
  });

  it('pins a preferred kind or exact id to the front', () => {
    expect(channelOrder(channels, 'smtp')[0].id).toBe('smtp');
    expect(channelOrder(channels, 'resend#2')[0].id).toBe('resend#2');
    const byKind = channelOrder(channels, 'resend').slice(0, 2).map((c) => c.kind);
    expect(byKind).toEqual(['resend', 'resend']);
  });

  it('ignores an unknown preference and handles no channels', () => {
    expect(channelOrder(channels, 'mailgun')).toHaveLength(4);
    expect(channelOrder([], 'smtp')).toEqual([]);
  });
});
