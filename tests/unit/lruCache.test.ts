import { describe, expect, it } from 'vitest';
import { DocumentParseCache, LruCache } from '../../src/core/cache/LruCache';

describe('LruCache and DocumentParseCache', () => {
  it('evicts the least recently used entry when exceeding maxSize', () => {
    const cache = new LruCache<string, number>(2);
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1); // 'a' becomes most recent
    cache.set('c', 3); // 'b' should be evicted

    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    expect(cache.get('c')).toBe(3);
  });

  it('invalidates cached documents when mtime changes or invalidate() is called', () => {
    const docCache = new DocumentParseCache<string>(10);
    docCache.set('file:///a.md', 100, '<h1>v1</h1>');

    expect(docCache.getIfFresh('file:///a.md', 100)).toBe('<h1>v1</h1>');
    expect(docCache.getIfFresh('file:///a.md', 200)).toBeUndefined();

    docCache.invalidate('file:///a.md');
    expect(docCache.getIfFresh('file:///a.md', 100)).toBeUndefined();
  });
});
