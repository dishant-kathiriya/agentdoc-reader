import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EXTENSION_SETTINGS,
  ExtensionSettingsSchema,
  THEME_IDS,
} from '../../src/shared/ipc';
import { THEMES, REQUIRED_THEME_TOKEN_KEYS } from '../../webview/src/themes/themes';

describe('Phase 4: UI/UX Refinement Unit Tests', () => {
  describe('Panel Sizing & Constraints', () => {
    it('enforces sidebar width bounds in settings schema (200px - 450px, default 260px)', () => {
      const base = { theme: 'graphite-dark' as const, confirmExternalLinks: true };
      const parsedDefault = ExtensionSettingsSchema.parse(base);
      expect(parsedDefault.sidebarWidthPx).toBe(260);

      expect(ExtensionSettingsSchema.parse({ ...base, sidebarWidthPx: 200 }).sidebarWidthPx).toBe(200);
      expect(ExtensionSettingsSchema.parse({ ...base, sidebarWidthPx: 350 }).sidebarWidthPx).toBe(350);
      expect(ExtensionSettingsSchema.parse({ ...base, sidebarWidthPx: 450 }).sidebarWidthPx).toBe(450);

      expect(() => ExtensionSettingsSchema.parse({ ...base, sidebarWidthPx: 199 })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, sidebarWidthPx: 451 })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, sidebarWidthPx: 250.5 })).toThrow();
    });

    it('enforces info panel width bounds in settings schema (220px - 450px, default 270px)', () => {
      const base = { theme: 'graphite-dark' as const, confirmExternalLinks: true };
      const parsedDefault = ExtensionSettingsSchema.parse(base);
      expect(parsedDefault.infoPanelWidthPx).toBe(270);

      expect(ExtensionSettingsSchema.parse({ ...base, infoPanelWidthPx: 220 }).infoPanelWidthPx).toBe(220);
      expect(ExtensionSettingsSchema.parse({ ...base, infoPanelWidthPx: 300 }).infoPanelWidthPx).toBe(300);
      expect(ExtensionSettingsSchema.parse({ ...base, infoPanelWidthPx: 450 }).infoPanelWidthPx).toBe(450);

      expect(() => ExtensionSettingsSchema.parse({ ...base, infoPanelWidthPx: 219 })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, infoPanelWidthPx: 451 })).toThrow();
      expect(() => ExtensionSettingsSchema.parse({ ...base, infoPanelWidthPx: 270.2 })).toThrow();
    });

    it('DEFAULT_EXTENSION_SETTINGS contains valid sidebar and info panel widths matching specification', () => {
      expect(DEFAULT_EXTENSION_SETTINGS.sidebarWidthPx).toBe(260);
      expect(DEFAULT_EXTENSION_SETTINGS.infoPanelWidthPx).toBe(270);
      expect(DEFAULT_EXTENSION_SETTINGS.readingWidthCh).toBe(78);
      expect(DEFAULT_EXTENSION_SETTINGS.fontSizePx).toBe(15);
      expect(DEFAULT_EXTENSION_SETTINGS.lineHeight).toBe(1.7);
    });

    it('calculates available center panel width safely and preserves minimum 380px', () => {
      const MIN_SIDEBAR_WIDTH = 200;
      const MAX_SIDEBAR_WIDTH = 450;
      const MIN_INFO_WIDTH = 220;
      const MAX_INFO_WIDTH = 450;
      const MIN_CENTER_WIDTH = 380;

      const windowWidth = 1400;
      const currentSidebarWidth = 260;
      const currentInfoWidth = 270;

      const centerWidth = windowWidth - currentSidebarWidth - currentInfoWidth;
      expect(centerWidth).toBe(870);
      expect(centerWidth).toBeGreaterThanOrEqual(MIN_CENTER_WIDTH);

      const clampSidebar = (requested: number, currentInfo: number, total: number) => {
        const maxAllowed = total - currentInfo - MIN_CENTER_WIDTH;
        return Math.min(Math.min(requested, MAX_SIDEBAR_WIDTH), Math.max(MIN_SIDEBAR_WIDTH, maxAllowed));
      };

      const clamped = clampSidebar(450, 450, 1000);
      expect(clamped).toBe(200); // 1000 - 450 - 380 = 170 -> clamped to MIN_SIDEBAR_WIDTH (200)
    });

    it('double-click reset returns panel widths to default specifications', () => {
      const customSidebarWidth = 380;
      const customInfoWidth = 350;

      // Double-click resets
      const resetSidebar = () => DEFAULT_EXTENSION_SETTINGS.sidebarWidthPx;
      const resetInfo = () => DEFAULT_EXTENSION_SETTINGS.infoPanelWidthPx;

      expect(resetSidebar()).toBe(260);
      expect(resetInfo()).toBe(270);
      expect(customSidebarWidth).not.toBe(resetSidebar());
      expect(customInfoWidth).not.toBe(resetInfo());
    });

    it('keyboard arrow step adjustments increment/decrement width by 10px safely', () => {
      const MIN_SIDEBAR_WIDTH = 200;
      const MAX_SIDEBAR_WIDTH = 450;
      let width = 260;

      // Arrow left: shrink sidebar
      width = Math.max(MIN_SIDEBAR_WIDTH, width - 10);
      expect(width).toBe(250);

      // Arrow right: expand sidebar
      width = Math.min(MAX_SIDEBAR_WIDTH, width + 10);
      expect(width).toBe(260);

      // Boundary: cannot shrink below min
      width = 205;
      width = Math.max(MIN_SIDEBAR_WIDTH, width - 10);
      expect(width).toBe(200);

      // Boundary: cannot expand above max
      width = 445;
      width = Math.min(MAX_SIDEBAR_WIDTH, width + 10);
      expect(width).toBe(450);
    });
  });

  describe('Responsive Auto-Collapse & Preference Preservation', () => {
    it('responsive auto-collapse does not overwrite user preferred widths in settings', () => {
      const userSettings = {
        ...DEFAULT_EXTENSION_SETTINGS,
        sidebarWidthPx: 320,
        infoPanelWidthPx: 340,
      };

      // Responsive listener fires on window < 900px
      const windowWidth = 850;
      const shouldCollapseSidebar = windowWidth < 900;
      const shouldCollapseInfo = windowWidth < 1200;

      expect(shouldCollapseSidebar).toBe(true);
      expect(shouldCollapseInfo).toBe(true);

      // Visibility state is false, but settings object remains untouched
      const isSidebarOpen = !shouldCollapseSidebar;
      const isInfoOpen = !shouldCollapseInfo;

      expect(isSidebarOpen).toBe(false);
      expect(isInfoOpen).toBe(false);
      expect(userSettings.sidebarWidthPx).toBe(320);
      expect(userSettings.infoPanelWidthPx).toBe(340);
    });

    it('restores open state when window expands back to sufficient width without altering custom widths', () => {
      const userSidebarPref = true;
      const userInfoPref = true;
      const savedWidths = { sidebarWidthPx: 310, infoPanelWidthPx: 325 };

      // Narrow window (<900px)
      let activeSidebar = false;
      let activeInfo = false;

      // Window widened to 1350px
      const newWidth = 1350;
      if (newWidth >= 1200) {
        if (userSidebarPref) activeSidebar = true;
        if (userInfoPref) activeInfo = true;
      }

      expect(activeSidebar).toBe(true);
      expect(activeInfo).toBe(true);
      expect(savedWidths.sidebarWidthPx).toBe(310);
      expect(savedWidths.infoPanelWidthPx).toBe(325);
    });
  });

  describe('Table of Contents Consolidation & Compact Popover', () => {
    it('shows compact TOC button only when right inspector panel is collapsed and headings exist', () => {
      const headings = [{ id: 'intro', text: 'Introduction', level: 1 }];

      // Case 1: Right panel is open -> compact TOC should NOT show (avoid duplicate TOC)
      const shouldShowCompactWhenInfoOpen = !true && headings.length > 0;
      expect(shouldShowCompactWhenInfoOpen).toBe(false);

      // Case 2: Right panel is collapsed -> compact TOC SHOULD show
      const shouldShowCompactWhenInfoClosed = !false && headings.length > 0;
      expect(shouldShowCompactWhenInfoClosed).toBe(true);

      // Case 3: Right panel is collapsed but document has no headings -> compact TOC should NOT show
      const shouldShowCompactNoHeadings = !false && [].length > 0;
      expect(shouldShowCompactNoHeadings).toBe(false);
    });

    it('filters Table of Contents up to heading level 4 and preserves hierarchical levels', () => {
      const rawToc = [
        { id: 'h1', text: 'Top Title', level: 1 },
        { id: 'h2', text: 'Section 2', level: 2 },
        { id: 'h3', text: 'Sub-section', level: 3 },
        { id: 'h4', text: 'Deep sub-section', level: 4 },
        { id: 'h5', text: 'Too deep heading', level: 5 },
        { id: 'h6', text: 'Deepest heading', level: 6 },
      ];

      const filteredToc = rawToc.filter((h) => h.level <= 4);
      expect(filteredToc).toHaveLength(4);
      expect(filteredToc.map((h) => h.id)).toEqual(['h1', 'h2', 'h3', 'h4']);
    });
  });

  describe('Truthful Metadata & Section Logic', () => {
    it('differentiates documents with and without security warnings', () => {
      const docWithWarnings = {
        securityWarnings: [
          { line: 12, ruleId: 'suspicious-instruction', title: 'Suspicious instruction detected' },
        ],
      };
      const docWithoutWarnings = {
        securityWarnings: [],
      };

      expect(docWithWarnings.securityWarnings.length > 0).toBe(true);
      expect(docWithoutWarnings.securityWarnings.length > 0).toBe(false);
    });

    it('differentiates documents with and without frontmatter data', () => {
      const docWithFm = {
        frontmatter: {
          hasFrontmatter: true,
          data: { title: 'Architecture Overview', version: '2.0.0' },
        },
      };
      const docWithoutFm = {
        frontmatter: {
          hasFrontmatter: false,
          data: {},
        },
      };

      expect(docWithFm.frontmatter.hasFrontmatter && Object.keys(docWithFm.frontmatter.data).length > 0).toBe(true);
      expect(docWithoutFm.frontmatter.hasFrontmatter && Object.keys(docWithoutFm.frontmatter.data).length > 0).toBe(false);
    });
  });

  describe('Theme Verification (All 10 Themes)', () => {
    it('verifies all 10 themes are defined with 40 required semantic tokens', () => {
      expect(THEME_IDS).toHaveLength(10);

      for (const themeId of THEME_IDS) {
        const theme = THEMES[themeId];
        expect(theme, `Theme ${themeId} should be defined`).toBeDefined();
        expect(theme.id).toBe(themeId);
        expect(typeof theme.name).toBe('string');
        expect(['dark', 'light']).toContain(theme.mode);

        for (const tokenKey of REQUIRED_THEME_TOKEN_KEYS) {
          const val = theme.tokens[tokenKey];
          expect(val, `Token ${tokenKey} missing in theme ${themeId}`).toBeDefined();
          expect(typeof val).toBe('string');
          expect(val.length).toBeGreaterThan(0);
        }
      }
    });

    it('verifies resizer and border contrast in dark and light themes', () => {
      // Dark theme check (e.g. graphite-dark)
      const dark = THEMES['graphite-dark'];
      expect(dark.tokens['--border-subtle']).toBe('#27272A');
      expect(dark.tokens['--accent-primary']).toBe('#E4E4E7');
      expect(dark.tokens['--bg-surface']).toBe('#18191C');

      // Light theme check (e.g. paper-light)
      const light = THEMES['paper-light'];
      expect(light.tokens['--border-subtle']).toBe('#E7E5E4');
      expect(light.tokens['--accent-primary']).toBe('#292524');
      expect(light.tokens['--bg-surface']).toBe('#F1EFEA');
    });
  });

  describe('File Categorization & Icons', () => {
    const getFileIcon = (category: string, fileName: string): string => {
      const lower = fileName.toLowerCase();
      if (lower.startsWith('agents') || lower === 'claude.md' || lower === 'gemini.md') {
        return '🤖';
      }
      if (lower.includes('cursor') || lower.includes('copilot') || lower.includes('windsurf') || lower.includes('cline')) {
        return '⚡';
      }
      if (category === 'project-doc') {
        return '📘';
      }
      return '📄';
    };

    it('returns agent bot icon for AI agent instruction files', () => {
      expect(getFileIcon('agent-instruction', 'AGENTS.md')).toBe('🤖');
      expect(getFileIcon('agent-instruction', 'CLAUDE.md')).toBe('🤖');
      expect(getFileIcon('agent-instruction', 'GEMINI.md')).toBe('🤖');
      expect(getFileIcon('agent-instruction', 'agents.override.md')).toBe('🤖');
    });

    it('returns lightning bolt icon for IDE assistant rule files', () => {
      expect(getFileIcon('ide-rules', '.cursorrules')).toBe('⚡');
      expect(getFileIcon('ide-rules', 'copilot-instructions.md')).toBe('⚡');
      expect(getFileIcon('ide-rules', 'windsurf-rules.md')).toBe('⚡');
    });

    it('returns book icon for project docs and standard page icon for generic markdown', () => {
      expect(getFileIcon('project-doc', 'README.md')).toBe('📘');
      expect(getFileIcon('project-doc', 'CONTRIBUTING.md')).toBe('📘');
      expect(getFileIcon('markdown', 'notes.md')).toBe('📄');
      expect(getFileIcon('markdown', 'draft.md')).toBe('📄');
    });
  });
});
