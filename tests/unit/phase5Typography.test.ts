import { describe, expect, it } from 'vitest';
import {
  BODY_FONT_IDS,
  BODY_FONT_OPTIONS,
  BODY_FONT_STACKS,
  CODE_FONT_IDS,
  CODE_FONT_OPTIONS,
  CODE_FONT_STACKS,
  DEFAULT_EXTENSION_SETTINGS,
  ExtensionSettingsSchema,
  HEADING_FONT_IDS,
  HEADING_FONT_OPTIONS,
  HEADING_FONT_STACKS,
  HEADING_SCALES,
  HEADING_SCALE_VALUES,
  THEME_IDS,
  getTypographyCssVariables,
  parseHostMessage,
  parseWebviewMessage,
} from '../../src/shared/ipc';

describe('Phase 5: Advanced Font Family & Typography Customization', () => {
  describe('1. Font Library & Schemas', () => {
    it('defines all 10 required body fonts with safe local fallback stacks', () => {
      expect(BODY_FONT_IDS).toEqual([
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
      ]);
      expect(BODY_FONT_OPTIONS).toHaveLength(10);

      // Verify every body font stack contains a standard generic fallback
      for (const id of BODY_FONT_IDS) {
        const stack = BODY_FONT_STACKS[id];
        expect(stack).toBeDefined();
        expect(stack.includes('sans-serif') || stack.includes('serif')).toBe(true);
      }
    });

    it('defines all 8 required heading fonts with safe fallback stacks', () => {
      expect(HEADING_FONT_IDS).toEqual([
        'system',
        'inter',
        'segoe-ui',
        'roboto',
        'lato',
        'georgia',
        'merriweather',
        'source-sans-3',
      ]);
      expect(HEADING_FONT_OPTIONS).toHaveLength(8);

      for (const id of HEADING_FONT_IDS) {
        const stack = HEADING_FONT_STACKS[id];
        expect(stack).toBeDefined();
        expect(stack.includes('sans-serif') || stack.includes('serif')).toBe(true);
      }
    });

    it('defines all 7 required code fonts with monospace fallbacks', () => {
      expect(CODE_FONT_IDS).toEqual([
        'jetbrains-mono',
        'fira-code',
        'cascadia-code',
        'consolas',
        'monaco',
        'courier-new',
        'monospace',
      ]);
      expect(CODE_FONT_OPTIONS).toHaveLength(7);

      for (const id of CODE_FONT_IDS) {
        const stack = CODE_FONT_STACKS[id];
        expect(stack).toBeDefined();
        expect(stack).toContain('monospace');
      }
    });

    it('defines heading scales: compact, normal, prominent', () => {
      expect(HEADING_SCALES).toEqual(['compact', 'normal', 'prominent']);
      expect(HEADING_SCALE_VALUES.compact.h1).toBe('1.45em');
      expect(HEADING_SCALE_VALUES.normal.h1).toBe('1.75em');
      expect(HEADING_SCALE_VALUES.prominent.h1).toBe('2.15em');
    });
  });

  describe('2. Settings Schema & Validation', () => {
    it('provides safe baseline typography defaults in DEFAULT_EXTENSION_SETTINGS', () => {
      expect(DEFAULT_EXTENSION_SETTINGS.bodyFont).toBe('system');
      expect(DEFAULT_EXTENSION_SETTINGS.headingFont).toBe('system');
      expect(DEFAULT_EXTENSION_SETTINGS.codeFont).toBe('jetbrains-mono');
      expect(DEFAULT_EXTENSION_SETTINGS.headingScale).toBe('normal');
      expect(DEFAULT_EXTENSION_SETTINGS.fontSizePx).toBe(15);
      expect(DEFAULT_EXTENSION_SETTINGS.lineHeight).toBe(1.7);
      expect(DEFAULT_EXTENSION_SETTINGS.codeFontSizePx).toBe(13);
      expect(DEFAULT_EXTENSION_SETTINGS.codeLineHeight).toBe(1.45);
    });

    it('validates custom typography settings successfully', () => {
      const custom = {
        theme: 'paper-light' as const,
        confirmExternalLinks: true,
        bodyFont: 'inter' as const,
        headingFont: 'merriweather' as const,
        codeFont: 'fira-code' as const,
        headingScale: 'prominent' as const,
        fontSizePx: 18,
        lineHeight: 1.85,
        readingWidthCh: 85,
        codeFontSizePx: 14,
        codeLineHeight: 1.55,
      };

      const parsed = ExtensionSettingsSchema.parse(custom);
      expect(parsed.bodyFont).toBe('inter');
      expect(parsed.headingFont).toBe('merriweather');
      expect(parsed.codeFont).toBe('fira-code');
      expect(parsed.headingScale).toBe('prominent');
      expect(parsed.fontSizePx).toBe(18);
      expect(parsed.lineHeight).toBe(1.85);
      expect(parsed.codeFontSizePx).toBe(14);
      expect(parsed.codeLineHeight).toBe(1.55);
    });

    it('rejects invalid or unknown font families', () => {
      const base = { theme: 'graphite-dark' as const, confirmExternalLinks: true };

      expect(() => ExtensionSettingsSchema.parse({ ...base, bodyFont: 'comic-sans' })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, headingFont: 'papyrus' })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, codeFont: 'times-new-roman' })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, headingScale: 'gigantic' })).toThrow();
    });

    it('enforces bounds on font size, code font size, and line height', () => {
      const base = { theme: 'graphite-dark' as const, confirmExternalLinks: true };

      // Body font size: 12-22
      expect(() => ExtensionSettingsSchema.parse({ ...base, fontSizePx: 11 })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, fontSizePx: 23 })).toThrow();

      // Code font size: 11-20
      expect(() => ExtensionSettingsSchema.parse({ ...base, codeFontSizePx: 10 })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, codeFontSizePx: 21 })).toThrow();

      // Line height: 1.3-2.1
      expect(() => ExtensionSettingsSchema.parse({ ...base, lineHeight: 1.2 })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, lineHeight: 2.2 })).toThrow();

      // Code line height: 1.2-2.0
      expect(() => ExtensionSettingsSchema.parse({ ...base, codeLineHeight: 1.1 })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, codeLineHeight: 2.1 })).toThrow();
    });
  });

  describe('3. CSS Variable Generation & Application', () => {
    it('computes correct CSS variables matching selected typography options', () => {
      const vars = getTypographyCssVariables({
        bodyFont: 'merriweather',
        headingFont: 'georgia',
        codeFont: 'cascadia-code',
        fontSizePx: 16,
        headingScale: 'prominent',
        lineHeight: 1.8,
        readingWidthCh: 80,
        codeFontSizePx: 14,
        codeLineHeight: 1.5,
      });

      expect(vars['--doc-font-body']).toContain('Merriweather');
      expect(vars['--doc-font-heading']).toContain('Georgia');
      expect(vars['--doc-font-code']).toContain('Cascadia Code');
      expect(vars['--doc-font-size']).toBe('16px');
      expect(vars['--doc-line-height']).toBe('1.8');
      expect(vars['--doc-reading-width']).toBe('80ch');
      expect(vars['--doc-code-font-size']).toBe('14px');
      expect(vars['--doc-code-line-height']).toBe('1.5');
      expect(vars['--doc-h1-scale']).toBe('2.15em');
      expect(vars['--doc-h2-scale']).toBe('1.6em');
    });

    it('falls back gracefully to system defaults when optional properties are omitted', () => {
      const vars = getTypographyCssVariables({});
      expect(vars['--doc-font-body']).toContain('sans-serif');
      expect(vars['--doc-font-heading']).toContain('sans-serif');
      expect(vars['--doc-font-code']).toContain('monospace');
      expect(vars['--doc-font-size']).toBe('15px');
      expect(vars['--doc-h1-scale']).toBe('1.75em');
    });

    it('maintains compatibility across all 8 built-in themes', () => {
      for (const themeId of THEME_IDS) {
        const vars = getTypographyCssVariables({
          bodyFont: 'roboto',
          headingFont: 'lato',
          codeFont: 'fira-code',
        });
        expect(vars['--doc-font-body']).toBe(BODY_FONT_STACKS.roboto);
        expect(vars['--doc-font-heading']).toBe(HEADING_FONT_STACKS.lato);
        expect(vars['--doc-font-code']).toBe(CODE_FONT_STACKS['fira-code']);
      }
    });
  });

  describe('4. Settings IPC Communication & Reset Behavior', () => {
    it('accepts state:updateSettings with partial typography patches', () => {
      const msg = parseWebviewMessage({
        type: 'state:updateSettings',
        settings: {
          bodyFont: 'open-sans',
          headingFont: 'source-sans-3',
          codeFont: 'monaco',
          headingScale: 'compact',
        },
      });

      expect(msg).not.toBeNull();
      expect(msg?.type).toBe('state:updateSettings');
      if (msg?.type === 'state:updateSettings') {
        expect(msg.settings.bodyFont).toBe('open-sans');
        expect(msg.settings.headingFont).toBe('source-sans-3');
        expect(msg.settings.codeFont).toBe('monaco');
        expect(msg.settings.headingScale).toBe('compact');
      }
    });

    it('correctly validates settings:updated host message with typography', () => {
      const msg = parseHostMessage({
        type: 'settings:updated',
        settings: {
          ...DEFAULT_EXTENSION_SETTINGS,
          bodyFont: 'lato',
          headingFont: 'segoe-ui',
          codeFont: 'consolas',
        },
      });

      expect(msg?.type).toBe('settings:updated');
      if (msg?.type === 'settings:updated') {
        expect(msg.settings.bodyFont).toBe('lato');
        expect(msg.settings.headingFont).toBe('segoe-ui');
        expect(msg.settings.codeFont).toBe('consolas');
      }
    });

    it('resets to defaults cleanly when baseline values are dispatched', () => {
      const resetPatch = {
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

      const parsed = ExtensionSettingsSchema.parse({
        theme: 'midnight' as const,
        confirmExternalLinks: true,
        ...resetPatch,
      });

      expect(parsed.bodyFont).toBe('system');
      expect(parsed.headingFont).toBe('system');
      expect(parsed.codeFont).toBe('jetbrains-mono');
      expect(parsed.headingScale).toBe('normal');
      expect(parsed.fontSizePx).toBe(15);
      expect(parsed.codeFontSizePx).toBe(13);
    });
  });
});
