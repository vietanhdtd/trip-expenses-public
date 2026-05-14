import { beforeEach, describe, expect, it, vi } from 'vitest';

const handler = vi.fn(() => new Response('ok'));
const createAuth = vi.fn(() => ({
  handler,
  api: { getSession: vi.fn() },
}));

vi.mock('../src/lib/auth', () => ({ createAuth }));

describe('HTTP bootstrap', () => {
  beforeEach(() => {
    handler.mockReset();
    createAuth.mockClear();
  });

  it('serves the health endpoint', async () => {
    const app = (await import('../src/index')).default;
    const res = await app.request('http://localhost/');
    expect(await res.json()).toMatchObject({ message: 'Trip Budget API', status: 'running' });
  });

  it('wires auth proxy requests', async () => {
    const app = (await import('../src/index')).default;
    await app.request('http://localhost/api/auth/session');
    expect(createAuth).toHaveBeenCalled();
    expect(handler).toHaveBeenCalled();
  });

  it('allows configured trusted origins and rejects untrusted origins', async () => {
    const app = (await import('../src/index')).default;

    const env = { WEB_APP_URL: 'https://app.tripbudget.example', ENVIRONMENT: 'production' };

    const allowed = await app.request('http://localhost/', {
      headers: { Origin: 'https://app.tripbudget.example' },
    }, env);
    expect(allowed.headers.get('access-control-allow-origin')).toBe('https://app.tripbudget.example');

    const untrusted = await app.request('http://localhost/', {
      headers: { Origin: 'https://evil.example' },
    }, env);
    expect(untrusted.headers.get('access-control-allow-origin')).toBeNull();
  });
});
