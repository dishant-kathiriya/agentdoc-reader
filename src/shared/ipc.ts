import { z } from 'zod';
import {
  BodyFontIdSchema,
  HeadingFontIdSchema,
  CodeFontIdSchema,
  HeadingScaleSchema,
  TextAlignSchema,
  type BodyFontId,
  type HeadingFontId,
  type CodeFontId,
  type HeadingScale,
  type TextAlign,
} from './typography';

export * from './typography';

export const THEME_IDS = [
  'graphite-dark',
  'paper-light',
  'emerald-dark',
  'sage-light',
  'midnight',
  'lavender-light',
  'warm-reading',
  'pure-white',
  'royal-purple',
  'forest-night',
] as const;

export const ThemeIdSchema = z.enum(THEME_IDS);
export type ThemeId = z.infer<typeof ThemeIdSchema>;

export const MAX_URI_LENGTH = 2048;
export const MAX_QUERY_LENGTH = 256;
export const MAX_ANCHOR_LENGTH = 256;

export const EditorIdSchema = z.enum(['vscode', 'antigravity', 'cursor', 'unknown']);
export type EditorId = z.infer<typeof EditorIdSchema>;

export const ExtensionSettingsSchema = z.object({
  theme: ThemeIdSchema,
  confirmExternalLinks: z.boolean(),
  autoOpenReadme: z.boolean().default(true),
  fontSizePx: z.number().int().min(10).max(32).default(15),
  readingWidthCh: z.number().int().min(55).max(100).default(78),
  lineHeight: z.number().min(1.2).max(2.5).default(1.7),
  density: z.enum(['compact', 'comfortable']).default('comfortable'),
  showToc: z.boolean().default(true),
  enableMermaid: z.boolean().default(true),
  enableSecretScan: z.boolean().default(true),
  enableSuspiciousInstructionScan: z.boolean().default(true),
  showCodeLineNumbers: z.boolean().default(false),
  sidebarWidthPx: z.number().int().min(200).max(450).default(260),
  infoPanelWidthPx: z.number().int().min(220).max(450).default(270),
  bodyFont: BodyFontIdSchema.default('system'),
  headingFont: HeadingFontIdSchema.default('system'),
  codeFont: CodeFontIdSchema.default('jetbrains-mono'),
  headingScale: HeadingScaleSchema.default('normal'),
  codeFontSizePx: z.number().int().min(11).max(20).default(13),
  codeLineHeight: z.number().min(1.2).max(2.0).default(1.45),
  inlineCodeFontSizePx: z.number().int().min(10).max(24).default(13),
  blockquoteFontSizePx: z.number().int().min(10).max(26).default(15),
  blockquoteItalic: z.boolean().default(false),
  textAlign: TextAlignSchema.default('left'),
  readingBold: z.boolean().default(false),
  readingItalic: z.boolean().default(false),
  readingUnderline: z.boolean().default(false),
  readingStrikethrough: z.boolean().default(false),
  customTextColor: z.string().regex(/^(?:|#[0-9a-fA-F]{6})$/).default(''),
  customHighlightColor: z.string().regex(/^(?:|#[0-9a-fA-F]{6})$/).default(''),
});
export type ExtensionSettings = z.infer<typeof ExtensionSettingsSchema>;

export const DEFAULT_EXTENSION_SETTINGS: ExtensionSettings = {
  theme: 'graphite-dark',
  confirmExternalLinks: true,
  autoOpenReadme: true,
  fontSizePx: 15,
  readingWidthCh: 78,
  lineHeight: 1.7,
  density: 'comfortable',
  showToc: true,
  enableMermaid: true,
  enableSecretScan: true,
  enableSuspiciousInstructionScan: true,
  showCodeLineNumbers: false,
  sidebarWidthPx: 260,
  infoPanelWidthPx: 270,
  bodyFont: 'system',
  headingFont: 'system',
  codeFont: 'jetbrains-mono',
  headingScale: 'normal',
  codeFontSizePx: 13,
  codeLineHeight: 1.45,
  inlineCodeFontSizePx: 13,
  blockquoteFontSizePx: 15,
  blockquoteItalic: false,
  textAlign: 'left',
  readingBold: false,
  readingItalic: false,
  readingUnderline: false,
  readingStrikethrough: false,
  customTextColor: '',
  customHighlightColor: '',
};

export const WebviewToHostMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('app:ready'),
  }),
  z.object({
    type: z.literal('document:open'),
    uri: z.string().min(1).max(MAX_URI_LENGTH),
    baseUri: z.string().min(1).max(MAX_URI_LENGTH).optional(),
    anchor: z.string().max(MAX_ANCHOR_LENGTH).optional(),
    requestId: z.number().int().optional(),
  }),
  z.object({
    type: z.literal('document:refresh'),
  }),
  z.object({
    type: z.literal('document:openInEditor'),
    uri: z.string().min(1).max(MAX_URI_LENGTH),
  }),
  z.object({
    type: z.literal('document:revealInExplorer'),
    uri: z.string().min(1).max(MAX_URI_LENGTH),
  }),
  z.object({
    type: z.literal('search:content'),
    query: z.string().min(1).max(MAX_QUERY_LENGTH),
  }),
  z.object({
    type: z.literal('state:toggleFavorite'),
    uri: z.string().min(1).max(MAX_URI_LENGTH),
  }),
  z.object({
    type: z.literal('link:openExternal'),
    url: z.string().min(1).max(MAX_URI_LENGTH),
  }),
  z.object({
    type: z.literal('state:updateSettings'),
    settings: ExtensionSettingsSchema.partial(),
  }),
  z.object({
    type: z.literal('navigation:openSettings'),
  }),
]);

export type WebviewToHostMessage = z.infer<typeof WebviewToHostMessageSchema>;

export const DocumentCategorySchema = z.enum([
  'project-doc',
  'agent-instruction',
  'markdown',
]);
export type DocumentCategory = z.infer<typeof DocumentCategorySchema>;

export const DiscoveredFileSchema = z.object({
  uri: z.string(),
  relativePath: z.string(),
  workspaceName: z.string(),
  fileName: z.string(),
  category: DocumentCategorySchema,
  formatId: z.string(),
  formatLabel: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  mtimeMs: z.number().nonnegative(),
});
export type DiscoveredFileDto = z.infer<typeof DiscoveredFileSchema>;

export const TocHeadingSchema = z.object({
  id: z.string(),
  text: z.string(),
  level: z.number().int().min(1).max(6),
});
export type TocHeadingDto = z.infer<typeof TocHeadingSchema>;

export const FrontmatterWarningSchema = z.object({
  line: z.number().int().nonnegative(),
  message: z.string(),
});

export const ReferencedFileSchema = z.object({
  rawRef: z.string(),
  resolvedPath: z.string(),
  uri: z.string().optional(),
  existsInWorkspace: z.boolean(),
});

export const RelatedAgentFileSchema = z.object({
  relativePath: z.string(),
  uri: z.string(),
  relationship: z.string(),
  verification: z.enum(['verified', 'inferred']),
});

export const SecurityWarningSchema = z.object({
  severity: z.enum(['info', 'warning']),
  category: z.enum(['secret', 'suspicious-instruction']),
  line: z.number().int().positive(),
  title: z.string(),
  explanation: z.string(),
  redactedMatch: z.string().optional(),
});
export type SecurityWarningDto = z.infer<typeof SecurityWarningSchema>;

export const AgentMetadataSchema = z.object({
  scopeLabel: z.string(),
  scopeVerification: z.enum(['verified', 'inferred']),
  validationWarnings: z.array(z.string()),
  referencedFiles: z.array(ReferencedFileSchema),
  relatedFiles: z.array(RelatedAgentFileSchema),
});
export type AgentMetadataDto = z.infer<typeof AgentMetadataSchema>;

export const LoadedDocumentSchema = z.object({
  uri: z.string(),
  fileName: z.string(),
  relativePath: z.string(),
  workspaceName: z.string(),
  category: DocumentCategorySchema,
  formatId: z.string(),
  formatLabel: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  mtimeMs: z.number().nonnegative(),
  lineCount: z.number().int().nonnegative(),
  wordCount: z.number().int().nonnegative(),
  rawSource: z.string(),
  html: z.string(),
  toc: z.array(TocHeadingSchema),
  frontmatter: z.object({
    hasFrontmatter: z.boolean(),
    data: z.record(z.string(), z.unknown()),
    warnings: z.array(FrontmatterWarningSchema),
  }),
  hasMermaid: z.boolean(),
  isLargeFile: z.boolean(),
  anchor: z.string().optional(),
  agentMetadata: AgentMetadataSchema.optional(),
  securityWarnings: z.array(SecurityWarningSchema),
});
export type LoadedDocumentDto = z.infer<typeof LoadedDocumentSchema>;

export const SearchMatchSchema = z.object({
  uri: z.string(),
  fileName: z.string(),
  relativePath: z.string(),
  line: z.number().int().positive(),
  snippet: z.string(),
});
export type SearchMatchDto = z.infer<typeof SearchMatchSchema>;

export const WorkspaceSummarySchema = z.object({
  editorId: EditorIdSchema,
  appName: z.string(),
  workspaceNames: z.array(z.string()),
  fileCount: z.number().int().nonnegative(),
});

export const HostToWebviewMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('host:initialized'),
    workspace: WorkspaceSummarySchema,
    settings: ExtensionSettingsSchema,
    files: z.array(DiscoveredFileSchema),
    favorites: z.array(z.string()),
    recentUris: z.array(z.string()),
    hasInitialTarget: z.boolean().optional(),
    activeDocumentUri: z.string().optional(),
  }),
  z.object({
    type: z.literal('workspace:filesUpdated'),
    files: z.array(DiscoveredFileSchema),
  }),
  z.object({
    type: z.literal('document:loaded'),
    document: LoadedDocumentSchema,
    requestId: z.number().int().optional(),
  }),
  z.object({
    type: z.literal('document:activeChanged'),
    uri: z.string().optional(),
  }),
  z.object({
    type: z.literal('search:results'),
    query: z.string(),
    matches: z.array(SearchMatchSchema),
  }),
  z.object({
    type: z.literal('state:userListsUpdated'),
    favorites: z.array(z.string()),
    recentUris: z.array(z.string()),
  }),
  z.object({
    type: z.literal('settings:updated'),
    settings: ExtensionSettingsSchema,
  }),
  z.object({
    type: z.literal('document:error'),
    code: z.string(),
    message: z.string(),
    requestId: z.number().int().optional(),
  }),
  z.object({
    type: z.literal('navigation:trigger'),
    target: z.enum(['quickSearch', 'settings', 'refresh']),
  }),
]);

export type HostToWebviewMessage = z.infer<typeof HostToWebviewMessageSchema>;

export function areUrisEqual(uriA?: string | null, uriB?: string | null): boolean {
  if (!uriA || !uriB) return false;
  if (uriA === uriB) return true;
  const norm = (s: string) => {
    try {
      return decodeURIComponent(s).replace(/\\/g, '/').toLowerCase().replace(/\/$/, '');
    } catch {
      return s.replace(/\\/g, '/').toLowerCase().replace(/\/$/, '');
    }
  };
  return norm(uriA) === norm(uriB);
}

export function parseWebviewMessage(raw: unknown): WebviewToHostMessage | null {
  const result = WebviewToHostMessageSchema.safeParse(raw);
  return result.success ? result.data : null;
}

export function parseHostMessage(raw: unknown): HostToWebviewMessage | null {
  const result = HostToWebviewMessageSchema.safeParse(raw);
  return result.success ? result.data : null;
}
