import { z } from 'zod';

export const BODY_FONT_IDS = [
  'system',
  'inter',
  'segoe-ui',
  'arial',
  'roboto',
  'open-sans',
  'lato',
  'source-sans-3',
  'georgia',
  'merriweather',
] as const;

export const BodyFontIdSchema = z.enum(BODY_FONT_IDS);
export type BodyFontId = z.infer<typeof BodyFontIdSchema>;

export const HEADING_FONT_IDS = [
  'system',
  'inter',
  'segoe-ui',
  'roboto',
  'lato',
  'georgia',
  'merriweather',
  'source-sans-3',
] as const;

export const HeadingFontIdSchema = z.enum(HEADING_FONT_IDS);
export type HeadingFontId = z.infer<typeof HeadingFontIdSchema>;

export const CODE_FONT_IDS = [
  'jetbrains-mono',
  'fira-code',
  'cascadia-code',
  'consolas',
  'monaco',
  'courier-new',
  'monospace',
] as const;

export const CodeFontIdSchema = z.enum(CODE_FONT_IDS);
export type CodeFontId = z.infer<typeof CodeFontIdSchema>;

export const HEADING_SCALES = ['compact', 'normal', 'prominent'] as const;
export const HeadingScaleSchema = z.enum(HEADING_SCALES);
export type HeadingScale = z.infer<typeof HeadingScaleSchema>;

export interface FontOption<T extends string> {
  id: T;
  label: string;
  category: 'Sans-Serif' | 'Serif' | 'Monospace';
  description: string;
}

export const BODY_FONT_OPTIONS: ReadonlyArray<FontOption<BodyFontId>> = [
  { id: 'system', label: 'System Default', category: 'Sans-Serif', description: 'Platform native clean UI font' },
  { id: 'inter', label: 'Inter', category: 'Sans-Serif', description: 'Contemporary high-legibility geometric sans' },
  { id: 'segoe-ui', label: 'Segoe UI', category: 'Sans-Serif', description: 'Windows native humanist sans-serif' },
  { id: 'arial', label: 'Arial', category: 'Sans-Serif', description: 'Universal neo-grotesque sans-serif' },
  { id: 'roboto', label: 'Roboto', category: 'Sans-Serif', description: 'Modern geometric neo-grotesque with open curves' },
  { id: 'open-sans', label: 'Open Sans', category: 'Sans-Serif', description: 'Humanist sans-serif with friendly open letters' },
  { id: 'lato', label: 'Lato', category: 'Sans-Serif', description: 'Harmonious semi-rounded warm sans-serif' },
  { id: 'source-sans-3', label: 'Source Sans 3', category: 'Sans-Serif', description: 'Adobe open-source UI & text workhorse' },
  { id: 'georgia', label: 'Georgia', category: 'Serif', description: 'Classic editorial transitional serif' },
  { id: 'merriweather', label: 'Merriweather', category: 'Serif', description: 'Designed for effortless long-form reading on screens' },
];

export const HEADING_FONT_OPTIONS: ReadonlyArray<FontOption<HeadingFontId>> = [
  { id: 'system', label: 'System Default', category: 'Sans-Serif', description: 'Platform native heading style' },
  { id: 'inter', label: 'Inter', category: 'Sans-Serif', description: 'Contemporary high-contrast heading font' },
  { id: 'segoe-ui', label: 'Segoe UI', category: 'Sans-Serif', description: 'Clean crisp Windows native headings' },
  { id: 'roboto', label: 'Roboto', category: 'Sans-Serif', description: 'Modern structured sans-serif headings' },
  { id: 'lato', label: 'Lato', category: 'Sans-Serif', description: 'Warm and friendly header proportions' },
  { id: 'georgia', label: 'Georgia', category: 'Serif', description: 'Distinguished literary serif titles' },
  { id: 'merriweather', label: 'Merriweather', category: 'Serif', description: 'Sturdy editorial serif with strong presence' },
  { id: 'source-sans-3', label: 'Source Sans 3', category: 'Sans-Serif', description: 'Authoritative Adobe technical headings' },
];

export const CODE_FONT_OPTIONS: ReadonlyArray<FontOption<CodeFontId>> = [
  { id: 'jetbrains-mono', label: 'JetBrains Mono', category: 'Monospace', description: 'Engineered specifically for developer reading' },
  { id: 'fira-code', label: 'Fira Code', category: 'Monospace', description: 'Popular developer monospace with clear distinct glyphs' },
  { id: 'cascadia-code', label: 'Cascadia Code', category: 'Monospace', description: 'Microsoft Windows Terminal modern monospace' },
  { id: 'consolas', label: 'Consolas', category: 'Monospace', description: 'Classic Microsoft programming font' },
  { id: 'monaco', label: 'Monaco', category: 'Monospace', description: 'Classic Apple macOS clean monospace' },
  { id: 'courier-new', label: 'Courier New', category: 'Monospace', description: 'Standard typewriter monospace legacy font' },
  { id: 'monospace', label: 'Monospace', category: 'Monospace', description: 'Host system fallback monospace' },
];

export const BODY_FONT_STACKS: Record<BodyFontId, string> = {
  system: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  inter: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  'segoe-ui': "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  arial: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
  roboto: "'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  'open-sans': "'Open Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  lato: "'Lato', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  'source-sans-3': "'Source Sans 3', 'Source Sans Pro', -apple-system, sans-serif",
  georgia: "Georgia, Cambria, 'Times New Roman', Times, serif",
  merriweather: "'Merriweather', Georgia, Cambria, serif",
};

export const HEADING_FONT_STACKS: Record<HeadingFontId, string> = {
  system: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  inter: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  'segoe-ui': "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  roboto: "'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  lato: "'Lato', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  georgia: "Georgia, Cambria, 'Times New Roman', Times, serif",
  merriweather: "'Merriweather', Georgia, Cambria, serif",
  'source-sans-3': "'Source Sans 3', 'Source Sans Pro', -apple-system, sans-serif",
};

export const CODE_FONT_STACKS: Record<CodeFontId, string> = {
  'jetbrains-mono': "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
  'fira-code': "'Fira Code', 'JetBrains Mono', Consolas, monospace",
  'cascadia-code': "'Cascadia Code', Consolas, 'Courier New', monospace",
  consolas: "Consolas, 'Courier New', monospace",
  monaco: "Monaco, Menlo, Consolas, monospace",
  'courier-new': "'Courier New', Courier, monospace",
  monospace: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
};

export interface HeadingScaleValues {
  h1: string;
  h2: string;
  h3: string;
  h4: string;
  h5: string;
  h6: string;
}

export const HEADING_SCALE_VALUES: Record<HeadingScale, HeadingScaleValues> = {
  compact: {
    h1: '1.45em',
    h2: '1.25em',
    h3: '1.12em',
    h4: '1.05em',
    h5: '1em',
    h6: '0.95em',
  },
  normal: {
    h1: '1.75em',
    h2: '1.35em',
    h3: '1.18em',
    h4: '1.08em',
    h5: '1em',
    h6: '0.95em',
  },
  prominent: {
    h1: '2.15em',
    h2: '1.6em',
    h3: '1.32em',
    h4: '1.18em',
    h5: '1.06em',
    h6: '1em',
  },
};

export function getTypographyCssVariables(settings: {
  bodyFont?: BodyFontId;
  headingFont?: HeadingFontId;
  codeFont?: CodeFontId;
  fontSizePx?: number;
  headingScale?: HeadingScale;
  lineHeight?: number;
  readingWidthCh?: number;
  codeFontSizePx?: number;
  codeLineHeight?: number;
}): Record<string, string> {
  const bodyFont = settings.bodyFont ?? 'system';
  const headingFont = settings.headingFont ?? 'system';
  const codeFont = settings.codeFont ?? 'jetbrains-mono';
  const headingScale = settings.headingScale ?? 'normal';
  const scale = HEADING_SCALE_VALUES[headingScale];

  return {
    '--doc-font-body': BODY_FONT_STACKS[bodyFont] ?? BODY_FONT_STACKS.system,
    '--doc-font-heading': HEADING_FONT_STACKS[headingFont] ?? HEADING_FONT_STACKS.system,
    '--doc-font-code': CODE_FONT_STACKS[codeFont] ?? CODE_FONT_STACKS['jetbrains-mono'],
    '--doc-font-size': `${settings.fontSizePx ?? 15}px`,
    '--doc-line-height': String(settings.lineHeight ?? 1.7),
    '--doc-reading-width': `${settings.readingWidthCh ?? 78}ch`,
    '--doc-code-font-size': `${settings.codeFontSizePx ?? 13}px`,
    '--doc-code-line-height': String(settings.codeLineHeight ?? 1.45),
    '--doc-h1-scale': scale.h1,
    '--doc-h2-scale': scale.h2,
    '--doc-h3-scale': scale.h3,
    '--doc-h4-scale': scale.h4,
    '--doc-h5-scale': scale.h5,
    '--doc-h6-scale': scale.h6,
  };
}
