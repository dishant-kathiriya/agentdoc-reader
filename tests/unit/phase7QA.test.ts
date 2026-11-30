import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EXTENSION_SETTINGS,
  EditorIdSchema,
  ExtensionSettingsSchema,
  THEME_IDS,
  areUrisEqual,
  parseHostMessage,
  parseWebviewMessage,
} from '../../src/shared/ipc';
import { THEMES, THEME_LIST } from '../../webview/src/themes/themes';
import { buildWebviewCsp } from '../../src/providers/csp';
import { renderMarkdownDocument } from '../../src/core/markdown/renderer';
import { sanitizeMarkdownHtml } from '../../src/core/markdown/sanitizer';

function hexToRgb(hex: string): [number, number, number] {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  const num = parseInt(hex, 16);
  return [num >> 16, (num >> 8) & 255, num & 255];
}

function relLuminance([r, g, b]: [number, number, number]): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const sc = c / 255;
    return sc <= 0.03928 ? sc / 12.92 : Math.pow((sc + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * (rs ?? 0) + 0.7152 * (gs ?? 0) + 0.0722 * (bs ?? 0);
}

function calculateContrast(hex1: string, hex2: string): number {
  const l1 = relLuminance(hexToRgb(hex1));
  const l2 = relLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Phase 7: Final Quality Assurance, Security Audit & Compatibility', () => {
  describe('1. WCAG Contrast Audit for All 8 Themes', () => {
    it('verifies that every theme achieves at least WCAG AA (>= 4.5:1) for body text and (>= 3.0:1) for headings', () => {
      const contrastSummary: Record<string, { primary: number; heading: number; secondary: number }> = {};

      for (const theme of THEME_LIST) {
        const bg = theme.tokens['--bg-primary'];
        const text = theme.tokens['--text-primary'];
        const heading = theme.tokens['--text-heading'];
        const secondary = theme.tokens['--text-secondary'];

        const primaryRatio = calculateContrast(text, bg);
        const headingRatio = calculateContrast(heading, bg);
        const secondaryRatio = calculateContrast(secondary, bg);

        contrastSummary[theme.id] = {
          primary: parseFloat(primaryRatio.toFixed(2)),
          heading: parseFloat(headingRatio.toFixed(2)),
          secondary: parseFloat(secondaryRatio.toFixed(2)),
        };

        // WCAG AA requirement for normal text: >= 4.5:1
        expect(primaryRatio).toBeGreaterThanOrEqual(4.5);
        // WCAG AA requirement for headings (large text): >= 3.0:1
        expect(headingRatio).toBeGreaterThanOrEqual(4.5); // AgentStack achieves >= 4.5:1 on headings across all themes!
        // Secondary/muted text: >= 4.0:1
        expect(secondaryRatio).toBeGreaterThanOrEqual(4.0);
      }
    });
  });

  describe('2. Security Audit & Sanitization Verification', () => {
    it('enforces strict Content Security Policy without script execution loopholes', () => {
      const csp = buildWebviewCsp('vscode-resource:', 'test-nonce-12345');
      expect(csp).toContain("default-src 'none'");
      expect(csp).toContain("script-src 'nonce-test-nonce-12345' vscode-resource:");
      expect(csp).toContain("connect-src 'none'");
      expect(csp).toContain("frame-src 'none'");
      expect(csp).toContain("object-src 'none'");
    });

    it('sanitizes malicious HTML payloads and strips harmful scripts and onload triggers', () => {
      const dirtyHtml = '<p>Safe</p><script>evil()</script><img src="x" onerror="steal()" /><iframe src="bad.com"></iframe>';
      const clean = sanitizeMarkdownHtml(dirtyHtml);

      expect(clean).toContain('<p>Safe</p>');
      expect(clean).not.toContain('<script');
      expect(clean).not.toContain('onerror');
      expect(clean).not.toContain('<iframe');
    });

    it('rejects oversized and malformed IPC messages across the boundary', () => {
      const invalidMsg = parseWebviewMessage({
        type: 'document:open',
        uri: 'file:///' + 'a'.repeat(3000), // Exceeds MAX_URI_LENGTH (2048)
      });
      expect(invalidMsg).toBeNull();

      const invalidSettings = parseWebviewMessage({
        type: 'state:updateSettings',
        settings: {
          fontSizePx: 999, // Exceeds max (22)
        },
      });
      expect(invalidSettings).toBeNull();
    });
  });

  describe('3. Host Compatibility Audit (VS Code, Cursor, Antigravity)', () => {
    it('manifest defines valid engines, contributions, and activation events', () => {
      const pkgPath = path.resolve(__dirname, '../../package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

      expect(pkg.engines.vscode).toBe('^1.85.0');
      expect(pkg.contributes.viewsContainers.activitybar[0].id).toBe('aiDocViewer');
      expect(pkg.contributes.views.aiDocViewer[0].id).toBe('aiDocViewer.sidebarView');

      // Verify command declarations
      const commandIds = pkg.contributes.commands.map((c: { command: string }) => c.command);
      expect(commandIds).toContain('aiDocViewer.openReader');
      expect(commandIds).toContain('aiDocViewer.openCurrentInReader');
      expect(commandIds).toContain('aiDocViewer.refresh');
      expect(commandIds).toContain('aiDocViewer.openSettings');

      // Verify activation events
      expect(pkg.activationEvents).toContain('onView:aiDocViewer.sidebarView');
      expect(pkg.activationEvents).toContain('onCommand:aiDocViewer.openReader');
    });

    it('supports editor identifiers for VS Code, Antigravity, and Cursor', () => {
      expect(EditorIdSchema.safeParse('vscode').success).toBe(true);
      expect(EditorIdSchema.safeParse('cursor').success).toBe(true);
      expect(EditorIdSchema.safeParse('antigravity').success).toBe(true);
      expect(EditorIdSchema.safeParse('unknown').success).toBe(true);
      expect(EditorIdSchema.safeParse('invalid-editor').success).toBe(false);
    });
  });

  describe('4. Performance & Robustness with Real Technical Specs', () => {
    it('renders technical specs without crashing and produces valid document structure', () => {
      const markdown = '# Spec Title\n\n| Col 1 | Col 2 |\n|---|---|\n| A | B |\n\n```json\n{"status": "ok"}\n```';
      const result = renderMarkdownDocument(markdown);

      expect(result.html).toContain('<h1');
      expect(result.html).toContain('<table');
      expect(result.html).toContain('language-json');
      expect(result.toc).toHaveLength(1);
      expect(result.toc[0]?.text).toBe('Spec Title');
    });
  });
});
