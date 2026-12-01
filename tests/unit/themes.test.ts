import { describe, expect, it } from 'vitest';
import { THEME_IDS } from '../../src/shared/ipc';
import {
  REQUIRED_THEME_TOKEN_KEYS,
  THEMES,
  THEME_LIST,
  getMermaidThemeConfig,
} from '../../webview/src/themes/themes';

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

describe('10-theme system and Mermaid theme mapping', () => {
  it('defines exactly 10 built-in themes matching THEME_IDS', () => {
    expect(THEME_LIST).toHaveLength(10);
    expect(Object.keys(THEMES).sort()).toEqual([...THEME_IDS].sort());
  });

  it('defines 100% of required semantic tokens as valid hex colors for every theme', () => {
    for (const theme of THEME_LIST) {
      for (const key of REQUIRED_THEME_TOKEN_KEYS) {
        const value = theme.tokens[key];
        expect(value, `${theme.id} missing ${key}`).toMatch(HEX_COLOR_REGEX);
      }
    }
  });

  it('maps all 8 themes to Mermaid themeVariables using resolved hex colors', () => {
    for (const theme of THEME_LIST) {
      const cfg = getMermaidThemeConfig(theme.id);
      expect(cfg.securityLevel).toBe('strict');
      expect(cfg.theme).toBe('base');
      expect(cfg.darkMode).toBe(theme.mode === 'dark');

      for (const [k, v] of Object.entries(cfg.themeVariables)) {
        if (k === 'darkMode') {
          continue;
        }
        expect(String(v)).not.toContain('var(');
        expect(String(v)).toMatch(HEX_COLOR_REGEX);
      }
    }
  });
});
