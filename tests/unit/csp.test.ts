import { describe, expect, it } from 'vitest';
import { buildWebviewCsp } from '../../src/providers/csp';

describe('buildWebviewCsp', () => {
  it('allows local cspSource and nonce scripts for Vite chunks while blocking unsafe directives', () => {
    const cspSource = 'vscode-webview://unit-test';
    const nonce = 'testNonce123';
    const csp = buildWebviewCsp(cspSource, nonce);

    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain(`script-src 'nonce-${nonce}' ${cspSource}`);
    expect(csp).toContain("connect-src 'none'");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("object-src 'none'");

    expect(csp).not.toContain('unsafe-eval');
    expect(csp).not.toContain('https:');
    expect(csp).not.toContain('http:');
  });
});
