import { Markup } from 'telegraf';
import {
  BRAND_PALETTES,
  COUNTRY_QUICK_PICKS,
  PAGE_COUNT_OPTIONS,
} from '../common/constants';
import {
  IMAGE_SOURCE_LABELS,
  ImageSource,
} from '../common/enums/image-source.enum';
import {
  OUTPUT_TYPE_LABELS,
  OutputType,
} from '../common/enums/output-type.enum';
import {
  WEBSITE_TYPE_LABELS,
  WebsiteType,
} from '../common/enums/website-type.enum';
import { SITE_PRESETS } from '../common/presets';
import type { WebsiteProject } from '../projects/entities/website-project.entity';

const btn = Markup.button.callback;

function chunk<T>(arr: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export function mainMenuKeyboard(ready: boolean) {
  return Markup.inlineKeyboard([
    [btn('⚙️ Settings', 'settings')],
    [
      btn(
        ready ? '✅ Create website' : '✅ Create (finish settings)',
        'create',
      ),
    ],
    [btn('♻️ Start over', 'startover'), btn('❓ Help', 'help')],
  ]);
}

export function settingsKeyboard(project: WebsiteProject, ready: boolean) {
  const s = project.settings;
  const v = (x: string | null | undefined, empty = '— not set') =>
    x ? x : empty;
  const typeLabel = s.websiteType
    ? WEBSITE_TYPE_LABELS[s.websiteType]
    : '— not set';
  const palette =
    BRAND_PALETTES.find((p) => p.primary === s.primaryColor)?.label ?? 'Custom';

  return Markup.inlineKeyboard([
    [btn('⚡ Quick start with a preset', 'edit:preset')],
    [btn(`📝 Subject: ${truncate(v(s.subject), 24)}`, 'edit:subject')],
    [
      btn(
        `🏷 Brand: ${s.brandName ? truncate(s.brandName, 24) : 'auto (from subject)'}`,
        'edit:brand',
      ),
    ],
    [btn(`🧩 Type: ${typeLabel}`, 'edit:type')],
    [btn(`🌍 Country: ${v(s.country)}`, 'edit:country')],
    [btn(`📄 Pages: ${s.pageCount}`, 'edit:pages')],
    [
      btn(
        `🖼 Images: ${IMAGE_SOURCE_LABELS[s.imageSource]} (auto-placed)`,
        'edit:imagesource',
      ),
    ],
    [
      btn(`🎨 Theme: ${palette}`, 'edit:palette'),
      btn(`🧱 Output: ${OUTPUT_TYPE_LABELS[s.outputType]}`, 'edit:output'),
    ],
    [btn(`🧾 Brief: ${s.brief ? 'edit' : 'add'}`, 'edit:brief')],
    [
      btn('⬅️ Back', 'menu'),
      btn(ready ? '✅ Create' : '✅ Create (finish)', 'create'),
    ],
  ]);
}

export function presetKeyboard() {
  const buttons = SITE_PRESETS.map((p) => [btn(p.label, `set:preset:${p.id}`)]);
  return Markup.inlineKeyboard([...buttons, [btn('⬅️ Back', 'settings')]]);
}

export function websiteTypeKeyboard() {
  const buttons = Object.values(WebsiteType).map((t) =>
    btn(WEBSITE_TYPE_LABELS[t], `set:type:${t}`),
  );
  return Markup.inlineKeyboard([
    ...chunk(buttons, 2),
    [btn('⬅️ Back', 'settings')],
  ]);
}

export function outputTypeKeyboard() {
  return Markup.inlineKeyboard([
    [
      btn(
        OUTPUT_TYPE_LABELS[OutputType.STATIC],
        `set:output:${OutputType.STATIC}`,
      ),
    ],
    [
      btn(
        OUTPUT_TYPE_LABELS[OutputType.NEXTJS],
        `set:output:${OutputType.NEXTJS}`,
      ),
    ],
    [btn('⬅️ Back', 'settings')],
  ]);
}

export function imageSourceKeyboard() {
  return Markup.inlineKeyboard([
    [
      btn(
        IMAGE_SOURCE_LABELS[ImageSource.STOCK],
        `set:imagesource:${ImageSource.STOCK}`,
      ),
    ],
    [
      btn(
        IMAGE_SOURCE_LABELS[ImageSource.AI],
        `set:imagesource:${ImageSource.AI}`,
      ),
    ],
    [btn('⬅️ Back', 'settings')],
  ]);
}

export function pagesKeyboard() {
  const buttons = PAGE_COUNT_OPTIONS.map((n) =>
    btn(String(n), `set:pages:${n}`),
  );
  return Markup.inlineKeyboard([
    ...chunk(buttons, 4),
    [btn('⬅️ Back', 'settings')],
  ]);
}

export function paletteKeyboard() {
  const buttons = BRAND_PALETTES.map((p) =>
    btn(p.label, `set:palette:${p.id}`),
  );
  return Markup.inlineKeyboard([
    ...chunk(buttons, 2),
    [btn('⬅️ Back', 'settings')],
  ]);
}

export function countryKeyboard() {
  const buttons = COUNTRY_QUICK_PICKS.map((c) => btn(c, `set:country:${c}`));
  return Markup.inlineKeyboard([
    ...chunk(buttons, 2),
    [btn('⌨️ Type another country', 'ask:country')],
    [btn('⬅️ Back', 'settings')],
  ]);
}

export function cancelKeyboard() {
  return Markup.inlineKeyboard([[btn('✖️ Cancel', 'settings')]]);
}

export function doneKeyboard() {
  return Markup.inlineKeyboard([[btn('⬅️ Back to menu', 'menu')]]);
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
