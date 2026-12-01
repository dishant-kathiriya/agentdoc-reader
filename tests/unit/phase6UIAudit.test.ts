import { describe, expect, it } from 'vitest';
import { THEME_IDS, DEFAULT_EXTENSION_SETTINGS, ExtensionSettingsSchema } from '../../src/shared/ipc';
import { THEMES, THEME_LIST, REQUIRED_THEME_TOKEN_KEYS } from '../../webview/src/themes/themes';

describe('Phase 6: UI/UX Audit and Professional Interface Refinement', () => {
  describe('1. Theme Contrast & Token Completeness', () => {
    it('defines exactly 10 themes with full token coverage and no missing keys', () => {
      expect(THEME_LIST).toHaveLength(10);
      for (const theme of THEME_LIST) {
        expect(THEME_IDS).toContain(theme.id);
        for (const token of REQUIRED_THEME_TOKEN_KEYS) {
          expect(theme.tokens[token]).toBeDefined();
          expect(theme.tokens[token].length).toBeGreaterThan(0);
        }
      }
    });

    it('ensures light themes have dark text and dark themes have light text for high contrast', () => {
      for (const theme of THEME_LIST) {
        const textPrimary = theme.tokens['--text-primary'].toUpperCase();
        const bgPrimary = theme.tokens['--bg-primary'].toUpperCase();

        if (theme.mode === 'dark') {
          // Dark themes should have light text
          expect(textPrimary.startsWith('#E') || textPrimary.startsWith('#F') || textPrimary.startsWith('#D')).toBe(true);
          // And dark backgrounds
          expect(bgPrimary.startsWith('#0') || bgPrimary.startsWith('#1') || bgPrimary.startsWith('#2')).toBe(true);
        } else {
          // Light themes should have dark text
          expect(textPrimary.startsWith('#1') || textPrimary.startsWith('#2') || textPrimary.startsWith('#0')).toBe(true);
          // And light backgrounds
          expect(bgPrimary.startsWith('#F') || bgPrimary.startsWith('#E')).toBe(true);
        }
      }
    });
  });

  describe('2. Component Sizing, Ranges & Responsive Constraints', () => {
    it('enforces safe sidebar and reading bounds in settings schema', () => {
      const base = { theme: 'graphite-dark' as const, confirmExternalLinks: true };
      const parsed = ExtensionSettingsSchema.parse(base);

      // Default bounds
      expect(parsed.sidebarWidthPx).toBe(260);
      expect(parsed.readingWidthCh).toBe(78);
      expect(parsed.fontSizePx).toBe(15);
      expect(parsed.lineHeight).toBe(1.7);
      expect(parsed.codeFontSizePx).toBe(13);
      expect(parsed.codeLineHeight).toBe(1.45);

      // Width ranges: 55ch to 100ch
      expect(ExtensionSettingsSchema.parse({ ...base, readingWidthCh: 55 }).readingWidthCh).toBe(55);
      expect(ExtensionSettingsSchema.parse({ ...base, readingWidthCh: 100 }).readingWidthCh).toBe(100);
      expect(() => ExtensionSettingsSchema.parse({ ...base, readingWidthCh: 54 })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, readingWidthCh: 101 })).toThrow();
    });

    it('enforces font scale values hierarchy for compact, normal, prominent', () => {
      const base = { theme: 'graphite-dark' as const, confirmExternalLinks: true };
      expect(ExtensionSettingsSchema.parse({ ...base, headingScale: 'compact' }).headingScale).toBe('compact');
      expect(ExtensionSettingsSchema.parse({ ...base, headingScale: 'normal' }).headingScale).toBe('normal');
      expect(ExtensionSettingsSchema.parse({ ...base, headingScale: 'prominent' }).headingScale).toBe('prominent');
    });
  });

  describe('3. Native Sidebar & Reader Architectural Alignment', () => {
    it('provides clean baseline settings synchronization without host theme modification', () => {
      expect(DEFAULT_EXTENSION_SETTINGS.theme).toBe('graphite-dark');
      expect(DEFAULT_EXTENSION_SETTINGS.confirmExternalLinks).toBe(true);
      expect(DEFAULT_EXTENSION_SETTINGS.autoOpenReadme).toBe(true);
    });

    it('preserves clean reset-to-defaults contract', () => {
      const custom = ExtensionSettingsSchema.parse({
        theme: 'midnight',
        confirmExternalLinks: false,
        autoOpenReadme: false,
        fontSizePx: 20,
        readingWidthCh: 95,
        lineHeight: 2.0,
        bodyFont: 'georgia',
        headingFont: 'merriweather',
        codeFont: 'cascadia-code',
        headingScale: 'prominent',
        codeFontSizePx: 16,
        codeLineHeight: 1.8,
      });

      expect(custom.bodyFont).toBe('georgia');

      // Reset patch
      const reset = {
        bodyFont: DEFAULT_EXTENSION_SETTINGS.bodyFont,
        headingFont: DEFAULT_EXTENSION_SETTINGS.headingFont,
        codeFont: DEFAULT_EXTENSION_SETTINGS.codeFont,
        fontSizePx: DEFAULT_EXTENSION_SETTINGS.fontSizePx,
        headingScale: DEFAULT_EXTENSION_SETTINGS.headingScale,
        lineHeight: DEFAULT_EXTENSION_SETTINGS.lineHeight,
        readingWidthCh: DEFAULT_EXTENSION_SETTINGS.readingWidthCh,
        codeFontSizePx: DEFAULT_EXTENSION_SETTINGS.codeFontSizePx,
        codeLineHeight: DEFAULT_EXTENSION_SETTINGS.codeLineHeight,
      };

      const restored = { ...custom, ...reset };
      expect(restored.bodyFont).toBe('system');
      expect(restored.headingFont).toBe('system');
      expect(restored.codeFont).toBe('jetbrains-mono');
      expect(restored.fontSizePx).toBe(15);
      expect(restored.headingScale).toBe('normal');
    });
  });
});
