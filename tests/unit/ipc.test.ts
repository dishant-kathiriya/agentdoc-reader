import { describe, expect, it } from 'vitest';
import {
  MAX_QUERY_LENGTH,
  MAX_URI_LENGTH,
  THEME_IDS,
  areUrisEqual,
  parseHostMessage,
  parseWebviewMessage,
} from '../../src/shared/ipc';

describe('IPC schemas and theme constraints', () => {
  it('defines exactly 10 built-in themes', () => {
    expect(THEME_IDS).toHaveLength(10);
  });

  it('accepts valid app:ready message from webview', () => {
    const parsed = parseWebviewMessage({ type: 'app:ready' });
    expect(parsed).toEqual({ type: 'app:ready' });
  });

  it('rejects unknown or oversized webview messages', () => {
    expect(parseWebviewMessage({ type: 'unknown:msg' })).toBeNull();
    expect(
      parseWebviewMessage({
        type: 'document:open',
        uri: 'a'.repeat(MAX_URI_LENGTH + 1),
      })
    ).toBeNull();
    expect(
      parseWebviewMessage({
        type: 'search:content',
        query: 'q'.repeat(MAX_QUERY_LENGTH + 1),
      })
    ).toBeNull();
  });

  it('accepts valid host:initialized message', () => {
    const parsed = parseHostMessage({
      type: 'host:initialized',
      workspace: {
        editorId: 'vscode',
        appName: 'Visual Studio Code',
        workspaceNames: ['demo'],
        fileCount: 0,
      },
      settings: {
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
      },
      files: [],
      favorites: [],
      recentUris: [],
    });
    expect(parsed?.type).toBe('host:initialized');
  });

  it('accepts document:open and document:loaded with requestId', () => {
    const openMsg = parseWebviewMessage({
      type: 'document:open',
      uri: 'file:///workspace/README.md',
      requestId: 42,
    });
    expect(openMsg).toEqual({
      type: 'document:open',
      uri: 'file:///workspace/README.md',
      requestId: 42,
    });

    const activeMsg = parseHostMessage({
      type: 'document:activeChanged',
      uri: 'file:///workspace/README.md',
    });
    expect(activeMsg?.type).toBe('document:activeChanged');
  });

  it('correctly compares canonical URIs with areUrisEqual across Windows casing and encoding', () => {
    expect(areUrisEqual('file:///c:/path/to/doc.md', 'file:///C:/path/to/doc.md')).toBe(true);
    expect(areUrisEqual('file:///e:/my%20folder/file.md', 'file:///E:/my folder/file.md')).toBe(true);
    expect(areUrisEqual('file:///path/to/dir/', 'file:///path/to/dir')).toBe(true);
    expect(areUrisEqual('file:///path/A.md', 'file:///path/B.md')).toBe(false);
    expect(areUrisEqual(undefined, null)).toBe(false);
  });
});
