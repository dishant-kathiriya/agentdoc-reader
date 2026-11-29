import { describe, expect, it } from 'vitest';
import { renderMarkdownDocument } from '../../src/core/markdown/renderer';

describe('renderMarkdownDocument', () => {
  it('renders GFM, headings, TOC, task lists, footnotes, and Prism code blocks', () => {
    const md = [
      '# Title',
      '',
      '## Section',
      '',
      '## Section',
      '',
      '- [x] Done task',
      '- [ ] Open task',
      '',
      '| Col A | Col B |',
      '| :--- | ---: |',
      '| 1 | 2 |',
      '',
      'Here is a footnote[^1].',
      '',
      '```ts',
      'const x: number = 42;',
      '```',
      '',
      '[^1]: Footnote text.',
    ].join('\n');

    const res = renderMarkdownDocument(md);
    expect(res.toc).toEqual([
      { id: 'title', text: 'Title', level: 1 },
      { id: 'section', text: 'Section', level: 2 },
      { id: 'section-1', text: 'Section', level: 2 },
    ]);
    expect(res.html).toContain('type="checkbox"');
    expect(res.html).toContain('disabled');
    expect(res.html).toContain('<table>');
    expect(res.html).toContain('language-typescript');
    expect(res.html).toContain('token keyword');
    expect(res.html).toContain('Footnote text.');
  });

  it('emits safe Mermaid placeholder without executing', () => {
    const md = '```mermaid\ngraph TD\n  A-->B\n```';
    const res = renderMarkdownDocument(md);
    expect(res.hasMermaid).toBe(true);
    expect(res.html).toContain('class="mermaid-block"');
    expect(res.html).toContain('data-mermaid-source="graph TD');
  });

  it('strips XSS payloads, dangerous links, and unsafe inputs', () => {
    const md = [
      '<script>alert(1)</script>',
      '<iframe src="https://evil.test"></iframe>',
      '<img src="https://example.com/a.png" onerror="alert(1)" />',
      '<input type="text" value="phish" />',
      '<a href="javascript:alert(1)">bad-raw</a>',
      '[bad](javascript:alert(1))',
      '[bad2](data:text/html,<script>alert(1)</script>)',
      '[good](https://example.com)',
    ].join('\n\n');

    const res = renderMarkdownDocument(md);
    expect(res.html).not.toContain('<script');
    expect(res.html).not.toContain('<iframe');
    expect(res.html).not.toContain('onerror');
    expect(res.html).not.toContain('type="text"');
    expect(res.html).not.toContain('href="javascript:');
    expect(res.html).not.toContain('href="data:text/html');
    expect(res.html).toContain('class="blocked-link"');
    expect(res.html).toContain('rel="noopener noreferrer"');
  });

  it('renders GitHub-style callouts for note, tip, important, warning, caution', () => {
    const md = [
      '> [!NOTE]',
      '> Useful information here.',
      '',
      '> [!TIP]',
      '> Helpful tip for the reader.',
      '',
      '> [!IMPORTANT]',
      '> Key takeaway.',
      '',
      '> [!WARNING]',
      '> Be careful with this.',
      '',
      '> [!CAUTION]',
      '> Danger ahead.',
    ].join('\n');

    const res = renderMarkdownDocument(md);
    expect(res.html).toContain('class="callout callout-note"');
    expect(res.html).toContain('class="callout callout-tip"');
    expect(res.html).toContain('class="callout callout-important"');
    expect(res.html).toContain('class="callout callout-warning"');
    expect(res.html).toContain('class="callout callout-caution"');
    expect(res.html).toContain('class="callout-title"');
    expect(res.html).toContain('Useful information here.');
  });

  it('supports extended Prism languages locally without external requests', () => {
    const md = [
      '```html',
      '<div class="box">Hello</div>',
      '```',
      '',
      '```powershell',
      'Get-ChildItem -Path C:\\',
      '```',
      '',
      '```toml',
      '[package]',
      'name = "agentdoc"',
      '```',
      '',
      '```docker',
      'FROM node:20-alpine',
      '```',
      '',
      '```graphql',
      'query GetUser { user { id name } }',
      '```',
      '',
      '```java',
      'public class Main { public static void main(String[] args) {} }',
      '```',
      '',
      '```cpp',
      '#include <iostream>',
      'int main() { return 0; }',
      '```',
    ].join('\n');

    const res = renderMarkdownDocument(md);
    expect(res.html).toContain('language-markup');
    expect(res.html).toContain('language-powershell');
    expect(res.html).toContain('language-toml');
    expect(res.html).toContain('language-docker');
    expect(res.html).toContain('language-graphql');
    expect(res.html).toContain('language-java');
    expect(res.html).toContain('language-cpp');
    // Ensure Prism tokens were applied
    expect(res.html).toContain('token');
  });

  it('falls back gracefully to plain text for unknown languages', () => {
    const md = '```unknownlang\nsome random text\n```';
    const res = renderMarkdownDocument(md);
    expect(res.html).toContain('language-unknownlang');
    expect(res.html).toContain('some random text');
  });
});
