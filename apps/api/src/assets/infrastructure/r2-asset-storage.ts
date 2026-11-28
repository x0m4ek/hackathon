import { AwsClient } from 'aws4fetch';
import { randomUUID } from 'node:crypto';
import type { R2Config } from '../../config';
import type { AssetStorage } from '../ports/asset-storage';

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'model/gltf-binary': 'glb',
  'application/pdf': 'pdf',
};

/** Uploads to a Cloudflare R2 bucket through its S3 API; images are served from the bucket's public URL. */
export class R2AssetStorage implements AssetStorage {
  private readonly client: AwsClient;

  constructor(private readonly config: R2Config) {
    this.client = new AwsClient({
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      service: 's3',
      region: 'auto',
    });
  }

  async put(mime: string, data: Buffer): Promise<{ id: string; url: string }> {
    const id = randomUUID();
    const key = `uploads/${id}.${EXTENSIONS[mime] ?? 'bin'}`;
    const { accountId, bucket, publicUrl } = this.config;
    const res = await this.client.fetch(
      `https://${accountId}.r2.cloudflarestorage.com/${bucket}/${key}`,
      {
        method: 'PUT',
        body: data,
        headers: {
          'Content-Type': mime,
          // Keys are never reused, so the object behind a URL never changes.
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      },
    );
    if (!res.ok) throw new Error(`R2 upload failed: ${res.status} ${await res.text()}`);
    return { id, url: `${publicUrl}/${key}` };
  }
}
