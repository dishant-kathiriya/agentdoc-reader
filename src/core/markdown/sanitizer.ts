import sanitizeHtml from 'sanitize-html';

const ALLOWED_TAGS: string[] = [
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'br', 'hr',
  'strong', 'em', 'b', 'i', 'u', 's', 'del', 'mark', 'sub', 'sup', 'kbd',
  'blockquote', 'pre', 'code', 'span', 'div',
  'ul', 'ol', 'li',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'a', 'img',
  'details', 'summary',
  'section', 'input',
];

const DANGEROUS_SCHEME_REGEX = /^\s*(?:javascript|vbscript|data\s*:\s*text\/html|file)\s*:/i;

export function isSafeHref(href: string): boolean {
  if (!href || DANGEROUS_SCHEME_REGEX.test(href)) {
    return false;
  }
  if (href.startsWith('#') || href.startsWith('/') || href.startsWith('./') || href.startsWith('../')) {
    return true;
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href)) {
    return /^(?:https?|mailto):/i.test(href);
  }
  // Relative path without leading ./ (e.g. "docs/guide.md")
  return true;
}

export function sanitizeMarkdownHtml(dirtyHtml: string): string {
  return sanitizeHtml(dirtyHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel', 'class', 'id'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      h1: ['id'],
      h2: ['id'],
      h3: ['id'],
      h4: ['id'],
      h5: ['id'],
      h6: ['id'],
      th: ['align'],
      td: ['align'],
      div: ['class', 'data-mermaid-b64', 'data-mermaid-source', 'data-language', 'data-diagram-type'],
      pre: ['class'],
      code: ['class'],
      span: ['class'],
      ul: ['class'],
      li: ['class', 'id'],
      section: ['class'],
      input: ['type', 'checked', 'disabled', 'class'],
      blockquote: ['class'],
      p: ['class'],
      details: ['open', 'class'],
      summary: ['class'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      img: ['http', 'https', 'vscode-webview-resource', 'data'],
      a: ['http', 'https', 'mailto'],
    },
    allowProtocolRelative: false,
    exclusiveFilter: (frame) => {
      // Only allow disabled GFM task-list checkboxes for <input>
      if (frame.tag === 'input') {
        const isCheckbox = frame.attribs.type === 'checkbox';
        const isDisabled = 'disabled' in frame.attribs;
        return !(isCheckbox && isDisabled);
      }
      return false;
    },
    transformTags: {
      a: (tagName, attribs): sanitizeHtml.Tag => {
        const href = attribs.href ?? '';
        if (!isSafeHref(href)) {
          return {
            tagName: 'span',
            attribs: { class: 'blocked-link' },
          };
        }
        const nextAttribs: sanitizeHtml.Attributes = { ...attribs };
        if (/^https?:/i.test(href)) {
          nextAttribs.rel = 'noopener noreferrer';
          nextAttribs.target = '_blank';
        }
        return {
          tagName,
          attribs: nextAttribs,
        };
      },
      img: (tagName, attribs): sanitizeHtml.Tag => {
        const src = attribs.src ?? '';
        // Block data:image/svg+xml or non-image data URIs
        if (/^\s*data:/i.test(src) && !/^\s*data:image\/(?:png|jpeg|jpg|gif|webp);base64,/i.test(src)) {
          return {
            tagName: 'span',
            attribs: { class: 'blocked-image' },
          };
        }
        const nextAttribs: sanitizeHtml.Attributes = {
          ...attribs,
          loading: 'lazy',
        };
        return {
          tagName,
          attribs: nextAttribs,
        };
      },
    },
  });
}
