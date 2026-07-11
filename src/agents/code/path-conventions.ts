import { OutputType } from '../../common/enums/output-type.enum';

/**
 * Single source of truth for where assets live and how they're referenced,
 * keyed by output type. Shared by the image, logo, code, and SEO agents so
 * paths never drift between the agent that writes a file and the one that
 * references it.
 */
export class PathConventions {
  constructor(private readonly outputType: OutputType) {}

  private get isNext(): boolean {
    return this.outputType === OutputType.NEXTJS;
  }

  imageFile(name: string): string {
    return this.isNext ? `public/images/${name}` : `assets/img/${name}`;
  }

  imageRef(name: string): string {
    return this.isNext ? `/images/${name}` : `assets/img/${name}`;
  }

  logoFile(name: string): string {
    return this.isNext ? `public/${name}` : `assets/img/${name}`;
  }

  logoRef(name: string): string {
    return this.isNext ? `/${name}` : `assets/img/${name}`;
  }

  /** Public-root file (sitemap, robots, favicon, manifest). */
  rootFile(name: string): string {
    return this.isNext ? `public/${name}` : name;
  }

  rootRef(name: string): string {
    return `/${name}`;
  }
}
