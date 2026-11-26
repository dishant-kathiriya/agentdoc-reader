import { describe, expect, it, vi } from 'vitest';

vi.mock('vscode', () => ({}));

import { detectEditorId } from '../../src/adapters/detect';

describe('detectEditorId', () => {
  it('detects Visual Studio Code', () => {
    expect(detectEditorId('Visual Studio Code', 'vscode')).toBe('vscode');
    expect(detectEditorId('Visual Studio Code - Insiders', 'vscode-insiders')).toBe('vscode');
  });

  it('detects Google Antigravity', () => {
    expect(detectEditorId('Antigravity', 'antigravity')).toBe('antigravity');
  });

  it('detects Cursor', () => {
    expect(detectEditorId('Cursor', 'cursor')).toBe('cursor');
  });

  it('falls back to unknown for unrecognized editors', () => {
    expect(detectEditorId('SomeOtherEditor', 'other')).toBe('unknown');
  });
});
