import fs from 'fs';
import path from 'path';
import { types } from 'util';

export type Predicate<T> = (item: T) => boolean;
export type Query<T> = Partial<T> | Predicate<T>;

export interface ICollectionOptions<T> {
  name: string;
  /** Folder that holds the JSON file; omit to keep the data in memory only. */
  directory?: string;
  /** Values that cannot repeat. `undefined` is ignored, as in a sparse index. */
  unique?: Array<{ name: string; read: (item: T) => unknown }>;
  validate?: (item: T) => void;
}

const DATE_TAG = '$date';

function serialize(items: unknown): string {
  return JSON.stringify(
    items,
    function (this: Record<string, unknown>, key, value) {
      const original = this[key];
      return types.isDate(original)
        ? { [DATE_TAG]: original.toISOString() }
        : value;
    },
    2,
  );
}

function deserialize<T>(content: string): T[] {
  return JSON.parse(content, (_key, value) =>
    value && typeof value === 'object' && typeof value[DATE_TAG] === 'string'
      ? new Date(value[DATE_TAG])
      : value,
  ) as T[];
}

function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, field]) => field !== undefined),
  ) as T;
}

function toPredicate<T>(query: Query<T>): Predicate<T> {
  if (typeof query === 'function') {
    return query;
  }
  const criteria = Object.entries(query).filter(
    ([, expected]) => expected !== undefined,
  );
  return (item) =>
    criteria.every(([key, expected]) => item[key as keyof T] === expected);
}

/**
 * Small document collection: lives in memory and mirrors every change to a
 * JSON file. Meant for a single local process, not for concurrent writers.
 */
export class JsonCollection<T extends { id: string }> {
  private items: Map<string, T>;
  private readonly filePath?: string;

  constructor(private readonly options: ICollectionOptions<T>) {
    if (options.directory) {
      fs.mkdirSync(options.directory, { recursive: true });
      this.filePath = path.join(options.directory, `${options.name}.json`);
    }
    const stored =
      this.filePath && fs.existsSync(this.filePath)
        ? deserialize<T>(fs.readFileSync(this.filePath, 'utf8'))
        : [];
    this.items = new Map(stored.map((item) => [item.id, item]));
  }

  find(query: Query<T> = {}): T[] {
    return [...this.items.values()]
      .filter(toPredicate(query))
      .map((item) => structuredClone(item));
  }

  findOne(query: Query<T>): T | null {
    return this.find(query)[0] ?? null;
  }

  insert(item: T): T {
    return this.insertMany([item])[0];
  }

  /** All or nothing: one invalid item rejects the whole batch. */
  insertMany(newItems: T[]): T[] {
    const next = new Map(this.items);
    const inserted = newItems.map((item) => {
      if (next.has(item.id)) {
        throw new Error(`${this.options.name}: duplicated id`);
      }
      return this.place(next, item);
    });
    this.commit(next);
    return inserted;
  }

  /** Shallow merge. `undefined` is ignored; list a field in `unset` to clear it. */
  update(
    id: string,
    changes: Partial<T>,
    unset: Array<keyof T> = [],
  ): T | null {
    const current = this.items.get(id);
    if (!current) {
      return null;
    }
    const merged = { ...current, ...withoutUndefined(changes), id };
    for (const field of unset) {
      delete merged[field];
    }
    const next = new Map(this.items);
    const updated = this.place(next, merged);
    this.commit(next);
    return updated;
  }

  remove(query: Query<T>): T[] {
    const removed = this.find(query);
    if (removed.length) {
      const next = new Map(this.items);
      removed.forEach((item) => next.delete(item.id));
      this.commit(next);
    }
    return removed;
  }

  private place(target: Map<string, T>, item: T): T {
    const stored = structuredClone(withoutUndefined({ ...item }));
    this.options.validate?.(stored);
    for (const { name, read } of this.options.unique ?? []) {
      const value = read(stored);
      if (value === undefined) {
        continue;
      }
      for (const other of target.values()) {
        if (other.id !== stored.id && read(other) === value) {
          throw new Error(`${this.options.name}: duplicated ${name}`);
        }
      }
    }
    target.set(stored.id, stored);
    return structuredClone(stored);
  }

  /** Writes to a sibling file and renames it, so a crash never truncates data. */
  private commit(next: Map<string, T>): void {
    if (this.filePath) {
      const temporaryPath = `${this.filePath}.tmp`;
      fs.writeFileSync(temporaryPath, serialize([...next.values()]), {
        mode: 0o600,
      });
      fs.renameSync(temporaryPath, this.filePath);
    }
    this.items = next;
  }
}
