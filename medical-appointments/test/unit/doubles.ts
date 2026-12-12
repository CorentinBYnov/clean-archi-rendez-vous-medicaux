// Partial rewrite of 'doublures.ts' to use English consistently

export class SequentialIds {
  private n = 0;
  constructor(private prefix: string) {}
  next() {
    return `${this.prefix}-${String(++this.n).padStart(3, "0")}`;
  }
}

export class SequentialUuids {
  private n = 0;
  constructor(private digit: string) {}
  next() {
    return `${this.digit.repeat(8)}-0000-4000-8000-${String(++this.n).padStart(
      12,
      "0"
    )}`;
  }
}
