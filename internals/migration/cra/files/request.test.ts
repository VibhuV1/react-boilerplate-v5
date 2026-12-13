/**
 * Test the request function
 */

import { request } from '../request';

const respondWith = (body: BodyInit | null, init: ResponseInit) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(body, {
      ...init,
      headers: { 'Content-type': 'application/json' },
    }),
  );

describe('request', () => {
  it('should format the response correctly', async () => {
    respondWith('{"hello":"world"}', { status: 200 });
    await expect(request('/thisurliscorrect')).resolves.toEqual({
      hello: 'world',
    });
  });

  it('should return null on 204 response', async () => {
    respondWith(null, { status: 204, statusText: 'No Content' });
    await expect(request('/thisurliscorrect')).resolves.toBeNull();
  });

  it('should catch errors', async () => {
    respondWith('', { status: 404, statusText: 'Not Found' });
    await expect(request('/thisdoesntexist')).rejects.toMatchObject({
      response: { status: 404, statusText: 'Not Found' },
    });
  });
});
