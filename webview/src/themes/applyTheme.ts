import type { ThemeId } from '../../../src/shared/ipc';
import { THEMES } from './themes';

export function applyThemeTokens(themeId: ThemeId): void {
  const theme = THEMES[themeId] ?? THEMES['graphite-dark'];
  const root = document.documentElement;
  root.setAttribute('data-theme', theme.id);
  for (const [key, value] of Object.entries(theme.tokens)) {
    root.style.setProperty(key, value);
  }
}
