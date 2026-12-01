import { z } from 'zod';

export const FONT_CATEGORIES = [
  'System Fonts',
  'Sans Serif',
  'Serif',
  'Monospace',
] as const;
export type FontCategory = (typeof FONT_CATEGORIES)[number];

export const BODY_FONT_IDS = [
  'system',
  'inter',
  'segoe-ui',
  'arial',
  'roboto',
  'open-sans',
  'lato',
  'source-sans-3',
  'verdana',
  'tahoma',
  'trebuchet-ms',
  'georgia',
  'merriweather',
  'cambria',
  'palatino',
  'garamond',
] as const;

export const BodyFontIdSchema = z.enum(BODY_FONT_IDS);
export type BodyFontId = z.infer<typeof BodyFontIdSchema>;

export const HEADING_FONT_IDS = [
  'system',
  'inter',
  'segoe-ui',
  'arial',
  'roboto',
  'open-sans',
  'lato',
  'source-sans-3',
  'verdana',
  'tahoma',
  'trebuchet-ms',
  'georgia',
  'merriweather',
  'cambria',
  'palatino',
  'garamond',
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

export const TEXT_ALIGN_OPTIONS = ['left', 'center', 'right', 'justify'] as const;
export const TextAlignSchema = z.enum(TEXT_ALIGN_OPTIONS);
export type TextAlign = z.infer<typeof TextAlignSchema>;

export interface FontOption<T extends string> {
  id: T;
  label: string;
  category: FontCategory;
  description: string;
  stack: string;
}

export const BODY_FONT_STACKS: Record<BodyFontId, string> = {
  system: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  inter: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  'segoe-ui': "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  arial: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
  roboto: "'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  'open-sans': "'Open Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  lato: "'Lato', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  'source-sans-3': "'Source Sans 3', 'Source Sans Pro', -apple-system, sans-serif",
  verdana: 'Verdana, Geneva, Tahoma, sans-serif',
  tahoma: 'Tahoma, Geneva, Verdana, sans-serif',
  'trebuchet-ms': "'Trebuchet MS', 'Lucida Sans Unicode', 'Lucida Grande', sans-serif",
  georgia: "Georgia, Cambria, 'Times New Roman', Times, serif",
  merriweather: "'Merriweather', Georgia, Cambria, serif",
  cambria: "Cambria, Georgia, 'Times New Roman', Times, serif",
  palatino: "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif",
  garamond: "Garamond, Baskerville, 'Baskerville Old Face', 'Hoefler Text', Georgia, serif",
};

export const HEADING_FONT_STACKS: Record<HeadingFontId, string> = {
  ...BODY_FONT_STACKS,
};

export const CODE_FONT_STACKS: Record<CodeFontId, string> = {
  'jetbrains-mono': "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
  'fira-code': "'Fira Code', 'JetBrains Mono', Consolas, monospace",
  'cascadia-code': "'Cascadia Code', Consolas, 'Courier New', monospace",
  consolas: "Consolas, 'Courier New', monospace",
  monaco: "Monaco, Menlo, Consolas, monospace",
  'courier-new': "'Courier New', Courier, monospace",
  monospace: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
};

export const BODY_FONT_OPTIONS: ReadonlyArray<FontOption<BodyFontId>> = [
  { id: 'system', label: 'System Default', category: 'System Fonts', description: 'Platform native clean UI font', stack: BODY_FONT_STACKS.system },
  { id: 'inter', label: 'Inter', category: 'Sans Serif', description: 'Contemporary high-legibility geometric sans', stack: BODY_FONT_STACKS.inter },
  { id: 'segoe-ui', label: 'Segoe UI', category: 'Sans Serif', description: 'Windows native humanist sans-serif', stack: BODY_FONT_STACKS['segoe-ui'] },
  { id: 'arial', label: 'Arial', category: 'Sans Serif', description: 'Universal neo-grotesque sans-serif', stack: BODY_FONT_STACKS.arial },
  { id: 'roboto', label: 'Roboto', category: 'Sans Serif', description: 'Modern geometric neo-grotesque with open curves', stack: BODY_FONT_STACKS.roboto },
  { id: 'open-sans', label: 'Open Sans', category: 'Sans Serif', description: 'Humanist sans-serif with friendly open letters', stack: BODY_FONT_STACKS['open-sans'] },
  { id: 'lato', label: 'Lato', category: 'Sans Serif', description: 'Harmonious semi-rounded warm sans-serif', stack: BODY_FONT_STACKS.lato },
  { id: 'source-sans-3', label: 'Source Sans 3', category: 'Sans Serif', description: 'Adobe open-source UI & text workhorse', stack: BODY_FONT_STACKS['source-sans-3'] },
  { id: 'verdana', label: 'Verdana', category: 'Sans Serif', description: 'Wide-proportioned screen-optimized humanist sans', stack: BODY_FONT_STACKS.verdana },
  { id: 'tahoma', label: 'Tahoma', category: 'Sans Serif', description: 'Compact, crisp UI sans-serif', stack: BODY_FONT_STACKS.tahoma },
  { id: 'trebuchet-ms', label: 'Trebuchet MS', category: 'Sans Serif', description: 'Distinctive humanist sans with open counters', stack: BODY_FONT_STACKS['trebuchet-ms'] },
  { id: 'georgia', label: 'Georgia', category: 'Serif', description: 'Classic editorial transitional serif', stack: BODY_FONT_STACKS.georgia },
  { id: 'merriweather', label: 'Merriweather', category: 'Serif', description: 'Designed for effortless long-form reading on screens', stack: BODY_FONT_STACKS.merriweather },
  { id: 'cambria', label: 'Cambria', category: 'Serif', description: 'Sturdy proportions engineered for on-screen reading', stack: BODY_FONT_STACKS.cambria },
  { id: 'palatino', label: 'Palatino', category: 'Serif', description: 'Classical Renaissance-inspired book serif', stack: BODY_FONT_STACKS.palatino },
  { id: 'garamond', label: 'Garamond', category: 'Serif', description: 'Timeless old-style literary serif', stack: BODY_FONT_STACKS.garamond },
];

export const HEADING_FONT_OPTIONS: ReadonlyArray<FontOption<HeadingFontId>> = BODY_FONT_OPTIONS;

export const CODE_FONT_OPTIONS: ReadonlyArray<FontOption<CodeFontId>> = [
  { id: 'jetbrains-mono', label: 'JetBrains Mono', category: 'Monospace', description: 'Engineered specifically for developer reading', stack: CODE_FONT_STACKS['jetbrains-mono'] },
  { id: 'fira-code', label: 'Fira Code', category: 'Monospace', description: 'Popular developer monospace with clear distinct glyphs', stack: CODE_FONT_STACKS['fira-code'] },
  { id: 'cascadia-code', label: 'Cascadia Code', category: 'Monospace', description: 'Microsoft Windows Terminal modern monospace', stack: CODE_FONT_STACKS['cascadia-code'] },
  { id: 'consolas', label: 'Consolas', category: 'Monospace', description: 'Classic Microsoft programming font', stack: CODE_FONT_STACKS.consolas },
  { id: 'monaco', label: 'Monaco', category: 'Monospace', description: 'Classic Apple macOS clean monospace', stack: CODE_FONT_STACKS.monaco },
  { id: 'courier-new', label: 'Courier New', category: 'Monospace', description: 'Standard typewriter monospace legacy font', stack: CODE_FONT_STACKS['courier-new'] },
  { id: 'monospace', label: 'Monospace', category: 'Monospace', description: 'Host system fallback monospace', stack: CODE_FONT_STACKS.monospace },
];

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

export interface TypographyVariableInput {
  bodyFont?: BodyFontId;
  headingFont?: HeadingFontId;
  codeFont?: CodeFontId;
  fontSizePx?: number;
  headingScale?: HeadingScale;
  lineHeight?: number;
  readingWidthCh?: number;
  codeFontSizePx?: number;
  codeLineHeight?: number;
  inlineCodeFontSizePx?: number;
  blockquoteFontSizePx?: number;
  blockquoteItalic?: boolean;
  textAlign?: TextAlign;
  readingBold?: boolean;
  readingItalic?: boolean;
  readingUnderline?: boolean;
  readingStrikethrough?: boolean;
  customTextColor?: string;
  customHighlightColor?: string;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function getTypographyCssVariables(
  settings: TypographyVariableInput
): Record<string, string> {
  const bodyFont = settings.bodyFont ?? 'system';
  const headingFont = settings.headingFont ?? 'system';
  const codeFont = settings.codeFont ?? 'jetbrains-mono';
  const headingScale = settings.headingScale ?? 'normal';
  const scale = HEADING_SCALE_VALUES[headingScale];

  const textDecorations: string[] = [];
  if (settings.readingUnderline) textDecorations.push('underline');
  if (settings.readingStrikethrough) textDecorations.push('line-through');

  const vars: Record<string, string> = {
    '--doc-font-body': BODY_FONT_STACKS[bodyFont] ?? BODY_FONT_STACKS.system,
    '--doc-font-heading': HEADING_FONT_STACKS[headingFont] ?? HEADING_FONT_STACKS.system,
    '--doc-font-code': CODE_FONT_STACKS[codeFont] ?? CODE_FONT_STACKS['jetbrains-mono'],
    '--doc-font-size': `${settings.fontSizePx ?? 15}px`,
    '--doc-line-height': String(settings.lineHeight ?? 1.7),
    '--doc-reading-width': `${settings.readingWidthCh ?? 78}ch`,
    '--doc-code-font-size': `${settings.codeFontSizePx ?? 13}px`,
    '--doc-code-line-height': String(settings.codeLineHeight ?? 1.45),
    '--doc-inline-code-font-size': `${settings.inlineCodeFontSizePx ?? 13}px`,
    '--doc-blockquote-font-size': `${settings.blockquoteFontSizePx ?? 15}px`,
    '--doc-blockquote-font-style': settings.blockquoteItalic ? 'italic' : 'normal',
    '--doc-text-align': settings.textAlign ?? 'left',
    '--doc-body-font-weight': settings.readingBold ? '600' : '400',
    '--doc-body-font-style': settings.readingItalic ? 'italic' : 'normal',
    '--doc-body-text-decoration': textDecorations.length > 0 ? textDecorations.join(' ') : 'none',
    '--doc-h1-scale': scale.h1,
    '--doc-h2-scale': scale.h2,
    '--doc-h3-scale': scale.h3,
    '--doc-h4-scale': scale.h4,
    '--doc-h5-scale': scale.h5,
    '--doc-h6-scale': scale.h6,
  };

  if (settings.customTextColor && HEX_COLOR_RE.test(settings.customTextColor)) {
    vars['--doc-custom-text-color'] = settings.customTextColor;
  }
  if (settings.customHighlightColor && HEX_COLOR_RE.test(settings.customHighlightColor)) {
    vars['--doc-custom-highlight-color'] = settings.customHighlightColor;
  }

  return vars;
}
