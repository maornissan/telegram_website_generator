import archiver from 'archiver';
import { PassThrough } from 'node:stream';

/**
 * Compress a directory into an in-memory ZIP buffer. The directory's contents
 * are placed under a single top-level folder named `rootName` so the archive
 * extracts cleanly (e.g. `my-site/index.html` rather than a loose `index.html`).
 */
export async function zipDirectory(
  sourceDir: string,
  rootName: string,
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const archive = archiver('zip', { zlib: { level: 9 } });
    const chunks: Buffer[] = [];
    const sink = new PassThrough();

    sink.on('data', (chunk: Buffer) => chunks.push(chunk));
    sink.on('end', () => resolve(Buffer.concat(chunks)));
    sink.on('error', reject);

    archive.on('warning', (err) => {
      // ENOENT and similar non-fatal warnings shouldn't abort the archive.
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') reject(err);
    });
    archive.on('error', reject);

    archive.pipe(sink);
    archive.directory(sourceDir, rootName);
    void archive.finalize();
  });
}
