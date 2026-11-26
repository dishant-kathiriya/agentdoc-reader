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
});
