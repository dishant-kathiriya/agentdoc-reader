import { z } from 'zod';

export const CursorMdcFrontmatterSchema = z
  .object({
    description: z.string().optional(),
    globs: z.union([z.string(), z.array(z.string())]).optional(),
    alwaysApply: z.boolean().optional(),
  })
  .passthrough();

export const CopilotPathFrontmatterSchema = z
  .object({
    applyTo: z.union([z.string(), z.array(z.string())]).optional(),
  })
  .passthrough();

export const KiroSteeringFrontmatterSchema = z
  .object({
    inclusion: z.enum(['always', 'fileMatch', 'manual']).optional(),
    fileMatchPattern: z.string().optional(),
  })
  .passthrough();

export const ContinueRulesFrontmatterSchema = z
  .object({
    name: z.string().optional(),
    globs: z.union([z.string(), z.array(z.string())]).optional(),
    alwaysApply: z.boolean().optional(),
  })
  .passthrough();

export function validateAgentFrontmatter(
  formatId: string,
  data: Record<string, unknown>
): string[] {
  const warnings: string[] = [];

  if (formatId === 'cursor-rules-legacy') {
    warnings.push(
      'Legacy .cursorrules format detected. Consider .cursor/rules/*.mdc for scoped rules.'
    );
    return warnings;
  }

  let result:
    | { success: true; data: unknown }
    | {
        success: false;
        error: { issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }> };
      }
    | null = null;

  switch (formatId) {
    case 'cursor-mdc':
      result = CursorMdcFrontmatterSchema.safeParse(data);
      if (result.success) {
        const parsed = result.data as z.infer<typeof CursorMdcFrontmatterSchema>;
        if (!parsed.alwaysApply && !parsed.description && !parsed.globs) {
          warnings.push(
            'Cursor MDC rule has no description, globs, or alwaysApply set.'
          );
        }
      }
      break;
    case 'copilot-path':
      result = CopilotPathFrontmatterSchema.safeParse(data);
      if (result.success) {
        const parsed = result.data as z.infer<typeof CopilotPathFrontmatterSchema>;
        if (!parsed.applyTo) {
          warnings.push('Path-specific Copilot instruction is missing an "applyTo" glob.');
        }
      }
      break;
    case 'kiro-steering':
      result = KiroSteeringFrontmatterSchema.safeParse(data);
      break;
    case 'continue-rules':
      result = ContinueRulesFrontmatterSchema.safeParse(data);
      break;
    default:
      break;
  }

  if (result && !result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path.join('.') || 'frontmatter';
      warnings.push(`Invalid "${field}": ${issue.message}`);
    }
  }

  return warnings;
}
