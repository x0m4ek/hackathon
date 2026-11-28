import { afterEach, describe, expect, it, vi } from 'vitest';
import { R2AssetStorage } from '../../../../src/assets/infrastructure/r2-asset-storage';

const config = {
  accountId: 'acc123',
  accessKeyId: 'AKIDEXAMPLE',
  secretAccessKey: 'secret',
  bucket: 'linkup',
  publicUrl: 'https://img.example.com',
};

describe('R2AssetStorage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('signs a PUT to the bucket and returns the public URL', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetch);

    const { id, url } = await new R2AssetStorage(config).put('image/jpeg', Buffer.from('jpeg'));

    expect(url).toBe(`https://img.example.com/uploads/${id}.jpg`);
    const request = fetch.mock.calls[0]![0] as Request;
    expect(request.method).toBe('PUT');
    expect(request.url).toBe(`https://acc123.r2.cloudflarestorage.com/linkup/uploads/${id}.jpg`);
    expect(request.headers.get('content-type')).toBe('image/jpeg');
    expect(request.headers.get('authorization')).toMatch(
      /^AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE\/\d{8}\/auto\/s3\/aws4_request/,
    );
    expect(Buffer.from(await request.arrayBuffer()).toString()).toBe('jpeg');
  });

  it('fails loudly when R2 rejects the upload', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('denied', { status: 403 })));
    await expect(new R2AssetStorage(config).put('image/png', Buffer.from('png'))).rejects.toThrow(
      'R2 upload failed: 403 denied',
    );
  });
});
