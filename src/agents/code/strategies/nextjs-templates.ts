/* Static source files for the generated Next.js project. Only lib/site.ts
 * varies per generation; these components render that data. Written without
 * backticks/${} so they embed safely in the generator. */

export const NEXT_GLOBAL_TYPES = `export interface ImgData { src: string; alt: string }
export interface CtaData { label: string; href: string }
export interface ItemData { title: string; text: string }
export interface SectionData {
  key: string;
  type: string;
  heading: string;
  subheading?: string;
  body?: string;
  bullets?: string[];
  items?: ItemData[];
  cta?: CtaData;
  images: ImgData[];
}
export interface PageData {
  key: string;
  title: string;
  navLabel: string;
  metaDescription: string;
  isHome: boolean;
  isLegal: boolean;
  sections: SectionData[];
}
export interface NavData { key: string; label: string; href: string }
export interface SiteData {
  siteName: string;
  tagline: string;
  contactEmail: string;
  footerAbout: string;
  primaryColor: string;
  accentColor: string;
  lang: string;
  dir: 'ltr' | 'rtl';
  logo: string | null;
  nav: NavData[];
  pages: PageData[];
}
`;

export const NEXT_LAYOUT = `import React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { siteData } from '../lib/site';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { NavScript } from '../components/NavScript';

export const metadata: Metadata = {
  title: { default: siteData.siteName, template: '%s | ' + siteData.siteName },
  description: siteData.tagline,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={siteData.lang} dir={siteData.dir}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        <NavScript />
      </body>
    </html>
  );
}
`;

export const NEXT_HEADER = `import React from 'react';
import { siteData } from '../lib/site';

export function Header() {
  return (
    <header className="site-header">
      <div className="container">
        <a className="brand" href="/">
          {siteData.logo ? <img src={siteData.logo} alt={siteData.siteName + ' logo'} /> : null}
          <span>{siteData.siteName}</span>
        </a>
        <button className="nav-toggle" aria-label="Toggle navigation" aria-expanded="false">&#9776;</button>
        <nav className="nav">
          {siteData.nav.map((n) => (
            <a key={n.key} href={n.href}>{n.label}</a>
          ))}
        </nav>
      </div>
    </header>
  );
}
`;

export const NEXT_FOOTER = `import React from 'react';
import { siteData } from '../lib/site';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="cols">
          <div>
            <h4>{siteData.siteName}</h4>
            <p>{siteData.footerAbout}</p>
          </div>
          <div>
            <h4>Pages</h4>
            <ul style={{ listStyle: 'none', padding: 0, lineHeight: 2 }}>
              {siteData.nav.map((n) => (
                <li key={n.key}><a href={n.href}>{n.label}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Legal</h4>
            <ul style={{ listStyle: 'none', padding: 0, lineHeight: 2 }}>
              <li><a href="/privacy">Privacy Policy</a></li>
              <li><a href="/terms">Terms of Use</a></li>
            </ul>
          </div>
        </div>
        <div className="fine">&copy; {year} {siteData.siteName}. All rights reserved.</div>
      </div>
    </footer>
  );
}
`;

export const NEXT_NAVSCRIPT = `'use client';
import { useEffect } from 'react';

// Progressive enhancement, mirrors the static site's main.js: a JS flag plus
// mobile nav, scroll-reveal, parallax hero, and a scroll-aware header. All
// motion is skipped under prefers-reduced-motion.
export function NavScript() {
  useEffect(() => {
    const doc = document.documentElement;
    doc.classList.add('js');

    const reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const toggle = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.nav');
    const navHandler = () => {
      nav!.classList.toggle('open');
      toggle!.setAttribute('aria-expanded', String(nav!.classList.contains('open')));
    };
    if (toggle && nav) toggle.addEventListener('click', navHandler);

    const revealables = Array.from(document.querySelectorAll('[data-reveal]'));
    let io: IntersectionObserver | null = null;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealables.forEach((el) => el.classList.add('is-visible'));
    } else {
      io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io!.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
      revealables.forEach((el) => io!.observe(el));
    }

    const heroMedia = document.querySelector('.hero .hero-media') as HTMLElement | null;
    const header = document.querySelector('.site-header');
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.pageYOffset || doc.scrollTop || 0;
        if (heroMedia && !reduceMotion) {
          heroMedia.style.transform = 'translate3d(0,' + (y * 0.25) + 'px,0)';
        }
        if (header) header.classList.toggle('scrolled', y > 8);
        ticking = false;
      });
    };
    if (heroMedia || header) {
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    return () => {
      if (toggle) toggle.removeEventListener('click', navHandler);
      window.removeEventListener('scroll', onScroll);
      if (io) io.disconnect();
    };
  }, []);
  return null;
}
`;

export const NEXT_SECTION = `import React from 'react';
import { siteData, type PageData, type SectionData } from '../lib/site';

function anchor(page: PageData, href: string): string {
  if (!href.startsWith('#')) return href;
  return page.isHome ? href : '/' + href;
}

export function Section({ s, page }: { s: SectionData; page: PageData }) {
  switch (s.type) {
    case 'hero':
      return <Hero s={s} page={page} />;
    case 'about':
      return <About s={s} />;
    case 'gallery':
      return <Gallery s={s} />;
    case 'stats':
      return <Stats s={s} />;
    case 'faq':
      return <Faq s={s} />;
    case 'cta':
      return <Cta s={s} page={page} />;
    case 'contact':
      return <Contact s={s} />;
    default:
      return <Cards s={s} />;
  }
}

function Hero({ s, page }: { s: SectionData; page: PageData }) {
  const img = s.images[0];
  return (
    <section className={img ? 'hero has-image' : 'hero'}>
      {img ? (
        <>
          <div className="hero-media" style={{ backgroundImage: 'url(' + img.src + ')' }} />
          <div className="hero-overlay" />
        </>
      ) : null}
      <div className="container">
        <h1>{s.heading}</h1>
        {s.subheading ? <p>{s.subheading}</p> : null}
        {s.cta ? (
          <div className="actions">
            <a className="btn" href={anchor(page, s.cta.href)}>{s.cta.label}</a>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function About({ s }: { s: SectionData }) {
  const img = s.images[0];
  return (
    <section id={s.type} data-reveal>
      <div className="container">
        <div className="section-head"><h2>{s.heading}</h2></div>
        {img ? <img src={img.src} alt={img.alt} loading="lazy" style={{ borderRadius: 'var(--radius)', marginBottom: 20 }} /> : null}
        {s.body ? <p>{s.body}</p> : null}
        {s.bullets && s.bullets.length ? (
          <ul className="checks">{s.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
        ) : null}
      </div>
    </section>
  );
}

const CARD_GLYPHS = ['\\u25C6', '\\u2726', '\\u25B2', '\\u25CF', '\\u271A', '\\u25C8'];

function Cards({ s }: { s: SectionData }) {
  const items = s.items || [];
  // All-or-nothing: illustrate a card grid only when every card has its own
  // image, otherwise give every card the same icon treatment so the grid stays
  // uniform and aligned rather than half-filled with photos.
  const withMedia = items.length > 0 && s.images.length >= items.length;
  return (
    <section id={s.type}>
      <div className="container">
        <div className="section-head center">
          <h2>{s.heading}</h2>
          {s.subheading ? <p className="muted">{s.subheading}</p> : null}
        </div>
        <div className={withMedia ? 'grid cards-media' : 'grid cards-icon'} data-reveal>
          {items.map((it, i) => (
            <div className="card" key={i}>
              {withMedia ? (
                <div className="card-media"><img src={s.images[i].src} alt={s.images[i].alt} loading="lazy" /></div>
              ) : (
                <div className="card-icon" aria-hidden="true">{CARD_GLYPHS[i % CARD_GLYPHS.length]}</div>
              )}
              <h3>{it.title}</h3>
              <p>{it.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Gallery({ s }: { s: SectionData }) {
  return (
    <section data-reveal>
      <div className="container">
        <div className="section-head center"><h2>{s.heading}</h2></div>
        <div className="gallery">
          {s.images.map((im, i) => <img key={i} src={im.src} alt={im.alt} loading="lazy" />)}
        </div>
      </div>
    </section>
  );
}

function Stats({ s }: { s: SectionData }) {
  return (
    <section data-reveal>
      <div className="container">
        <div className="grid">
          {(s.items || []).map((it, i) => (
            <div className="card stat" key={i}>
              <div className="num">{it.title}</div>
              <div className="muted">{it.text}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq({ s }: { s: SectionData }) {
  return (
    <section className="faq" data-reveal>
      <div className="container" style={{ maxWidth: 760 }}>
        <div className="section-head"><h2>{s.heading}</h2></div>
        {(s.items || []).map((it, i) => (
          <details key={i}><summary>{it.title}</summary><p>{it.text}</p></details>
        ))}
      </div>
    </section>
  );
}

function Cta({ s, page }: { s: SectionData; page: PageData }) {
  return (
    <section data-reveal>
      <div className="container" style={{ textAlign: 'center' }}>
        <h2>{s.heading}</h2>
        {s.subheading ? <p className="muted">{s.subheading}</p> : null}
        {s.cta ? <a className="btn" href={anchor(page, s.cta.href)}>{s.cta.label}</a> : null}
      </div>
    </section>
  );
}

function Contact({ s }: { s: SectionData }) {
  return (
    <section id="contact" data-reveal>
      <div className="container">
        <div className="section-head"><h2>{s.heading}</h2>{s.subheading ? <p className="muted">{s.subheading}</p> : null}</div>
        {s.body ? <p>{s.body}</p> : null}
        <form className="contact-form" action={'mailto:' + siteData.contactEmail} method="post" encType="text/plain">
          <input type="text" name="name" placeholder="Your name" required />
          <input type="email" name="email" placeholder="Your email" required />
          <textarea name="message" rows={4} placeholder="How can we help?" required />
          <button className="btn" type="submit">Send message</button>
        </form>
      </div>
    </section>
  );
}
`;

export const NEXT_CONFIG = `/** @type {import('next').NextConfig} */
const nextConfig = { reactStrictMode: true };
export default nextConfig;
`;

export const NEXT_TSCONFIG = `{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }]
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
`;

export const NEXT_ENV_D = `/// <reference types="next" />
/// <reference types="next/image-types/global" />
`;

export const NEXT_GITIGNORE = `/node_modules
/.next
/out
.env*
`;

export function nextPackageJson(name: string): string {
  return JSON.stringify(
    {
      name: name || 'generated-site',
      version: '0.1.0',
      private: true,
      scripts: {
        dev: 'next dev',
        build: 'next build',
        start: 'next start',
        lint: 'next lint',
      },
      dependencies: {
        next: '^14.2.5',
        react: '^18.3.1',
        'react-dom': '^18.3.1',
      },
      devDependencies: {
        '@types/node': '^20',
        '@types/react': '^18',
        '@types/react-dom': '^18',
        typescript: '^5',
      },
    },
    null,
    2,
  );
}

export function nextReadme(brand: string): string {
  return [
    '# ' + brand,
    '',
    'A Next.js (App Router) website generated by the Telegram Website Generator.',
    '',
    '## Run',
    '',
    '```bash',
    'npm install',
    'npm run dev',
    '```',
    '',
    'Then open http://localhost:3000.',
    '',
    'Content lives in `lib/site.ts`; presentation in `components/` and `app/globals.css`.',
    '',
  ].join('\n');
}
