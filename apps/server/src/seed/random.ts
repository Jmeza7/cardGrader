/** Small deterministic random generator (mulberry32). Not for security. */
export class Random {
  #state: number;

  constructor(seed: number) {
    this.#state = seed >>> 0;
  }

  /** From 0 (included) to 1 (excluded). */
  next(): number {
    this.#state = (this.#state + 0x6d2b79f5) >>> 0;
    let t = this.#state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  }

  float(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Integer between min and max, both included. */
  int(min: number, max: number): number {
    return Math.floor(this.float(min, max + 1));
  }

  pick<T>(items: readonly T[]): T {
    const item = items[this.int(0, items.length - 1)];
    if (item === undefined) throw new Error('Cannot pick from an empty list');
    return item;
  }

  /** All the items in random order; heavier items tend to come first. */
  shuffle<T>(items: readonly T[], weight: (item: T) => number = () => 1): T[] {
    return items
      .map((item) => ({ item, key: this.next() ** (1 / weight(item)) }))
      .sort((a, b) => b.key - a.key)
      .map(({ item }) => item);
  }
}
