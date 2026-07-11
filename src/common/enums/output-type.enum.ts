export enum OutputType {
  /** Self-contained static HTML/CSS/JS — no build step. */
  STATIC = 'static',
  /** Next.js App Router project. */
  NEXTJS = 'nextjs',
}

export const OUTPUT_TYPE_LABELS: Record<OutputType, string> = {
  [OutputType.STATIC]: '📄 Static HTML/CSS/JS',
  [OutputType.NEXTJS]: '⚛️ Next.js (React)',
};
