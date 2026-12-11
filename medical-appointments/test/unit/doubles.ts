// Partial rewrite of 'doublures.ts' to use English consistently

export class SequentialIds {
  private n = 0;
  constructor(private prefix: string) {}
  next() {
    return `${this.prefix}-${String(++this.n).padStart(3, "0")}`;
  }
}
