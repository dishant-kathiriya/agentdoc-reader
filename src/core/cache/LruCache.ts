export class LruCache<K, V> {
  private readonly map = new Map<K, V>();

  constructor(private readonly maxSize: number = 50) {
    if (maxSize < 1) {
      throw new Error('LruCache maxSize must be at least 1.');
    }
  }

  get size(): number {
    return this.map.size;
  }

  get(key: K): V | undefined {
    const value = this.map.get(key);
    if (value === undefined) {
      return undefined;
    }
    // Refresh recency
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  set(key: K, value: V): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.maxSize) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) {
        this.map.delete(oldestKey);
      }
    }
    this.map.set(key, value);
  }

  delete(key: K): boolean {
    return this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }
}

export interface CachedDocumentEntry<T> {
  mtimeMs: number;
  value: T;
}

export class DocumentParseCache<T> {
  private readonly cache: LruCache<string, CachedDocumentEntry<T>>;

  constructor(maxDocuments: number = 50) {
    this.cache = new LruCache<string, CachedDocumentEntry<T>>(maxDocuments);
  }

  getIfFresh(uri: string, mtimeMs: number): T | undefined {
    const entry = this.cache.get(uri);
    if (!entry || entry.mtimeMs !== mtimeMs) {
      return undefined;
    }
    return entry.value;
  }

  set(uri: string, mtimeMs: number, value: T): void {
    this.cache.set(uri, { mtimeMs, value });
  }

  invalidate(uri: string): boolean {
    return this.cache.delete(uri);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }
}
