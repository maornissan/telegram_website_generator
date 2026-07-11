import { Logger } from '@nestjs/common';
import { extFromContentType } from '../ext.util';
import type {
  ImageBytes,
  ImageProvider,
  ImageResult,
  ImageSearchQuery,
} from '../image.types';

interface UnsplashPhoto {
  width: number;
  height: number;
  alt_description: string | null;
  description: string | null;
  urls: { raw: string; full: string; regular: string; small: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
}

/**
 * Configuration for the Unsplash provider. An app registered at
 * https://unsplash.com/oauth/applications is issued three credentials:
 *
 *  - `accessKey`     — the public key. Required for search/fetch/download,
 *                      sent as the `Client-ID` Authorization header.
 *  - `applicationId` — the app's numeric id. Not needed for public actions;
 *                      kept for completeness / future OAuth use.
 *  - `secretKey`     — used only for the OAuth *user* authentication flow
 *                      (acting on behalf of a logged-in user). Unused here.
 *
 * `appName` is required by the attribution guideline: links back to the
 * photographer and to Unsplash must carry `utm_source`/`utm_medium`.
 * @see https://unsplash.com/documentation#authorization
 * @see https://help.unsplash.com/api-guidelines/guideline-attribution
 */
export interface UnsplashConfig {
  accessKey: string;
  applicationId?: string;
  secretKey?: string;
  appName: string;
}

/** Unsplash search provider. Authenticates with the access key (`Client-ID`),
 *  honors the download-tracking guideline on use, and builds UTM attribution
 *  links per the API guidelines. */
export class UnsplashProvider implements ImageProvider {
  readonly name = 'unsplash';
  readonly isReal = true;
  private readonly logger = new Logger(UnsplashProvider.name);
  private readonly accessKey: string;
  private readonly utm: string;

  constructor(config: UnsplashConfig) {
    if (!config.accessKey) {
      throw new Error('UnsplashProvider requires an access key');
    }
    this.accessKey = config.accessKey;
    this.utm = `utm_source=${encodeURIComponent(config.appName)}&utm_medium=referral`;
  }

  /** Common headers for every Unsplash API call. */
  private apiHeaders(): Record<string, string> {
    return {
      Authorization: `Client-ID ${this.accessKey}`,
      'Accept-Version': 'v1',
    };
  }

  /** Append the required UTM params to an unsplash.com attribution link. */
  private withUtm(link: string): string {
    return `${link}${link.includes('?') ? '&' : '?'}${this.utm}`;
  }

  /** Downscale a `raw` Unsplash URL via its Imgix params: cap the width, encode
   *  as progressive JPEG, and trade a little quality for far fewer bytes. The
   *  `raw` URL already carries base params, so we append with `&`. */
  private sizedUrl(raw: string): string {
    const params = 'w=1600&q=75&fm=jpg&fit=max&auto=compress';
    return `${raw}${raw.includes('?') ? '&' : '?'}${params}`;
  }

  async search(query: ImageSearchQuery): Promise<ImageResult[]> {
    const url = new URL('https://api.unsplash.com/search/photos');
    url.searchParams.set('query', query.query);
    url.searchParams.set('per_page', String(Math.min(query.count, 30)));
    url.searchParams.set('content_filter', 'high');
    if (query.orientation)
      url.searchParams.set('orientation', query.orientation);

    const res = await fetch(url, { headers: this.apiHeaders() });
    if (!res.ok) {
      this.logger.error(`Unsplash search ${res.status}`);
      throw new Error(`Unsplash API error ${res.status}`);
    }
    const json = (await res.json()) as { results: UnsplashPhoto[] };
    return json.results.map((p) => ({
      // Fetch a width-capped, compressed JPEG rather than the full `regular`
      // asset. Unsplash's dynamic-image params (Imgix) keep quality high while
      // cutting bytes several-fold, which keeps the bundled site zip small
      // enough for Telegram's 50 MB document limit.
      url: this.sizedUrl(p.urls.raw),
      thumbUrl: p.urls.small,
      width: p.width,
      height: p.height,
      alt: p.alt_description ?? p.description ?? query.query,
      query: query.query,
      provider: this.name,
      author: p.user.name,
      authorUrl: this.withUtm(p.user.links.html),
      sourceUrl: this.withUtm(p.links.html),
      trackUrl: p.links.download_location,
    }));
  }

  async fetchBytes(result: ImageResult): Promise<ImageBytes> {
    // Per API guidelines, trigger a download event when the photo is used.
    // This is a tracking-only ping; the image itself is hotlinked from urls.*.
    if (result.trackUrl) {
      fetch(result.trackUrl, { headers: this.apiHeaders() }).catch(
        () => undefined,
      );
    }
    const res = await fetch(result.url);
    if (!res.ok) throw new Error(`Unsplash download error ${res.status}`);
    const contentType = res.headers.get('content-type') ?? 'image/jpeg';
    const data = Buffer.from(await res.arrayBuffer());
    return { data, contentType, ext: extFromContentType(contentType) };
  }
}
