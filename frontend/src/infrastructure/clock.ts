export class Clock {
  static create() {
    return new Clock(Date);
  }

  static createNull(now = "1970-01-01T00:00:00Z") {
    return new Clock(StubbedDate, now);
  }

  private readonly _dateClass: new (isoString?: string) => Date;
  private readonly _now: string | undefined;

  constructor(dateClass: new (isoString?: string) => Date, now?: string) {
    this._dateClass = dateClass;
    this._now = now;
  }

  now(): string {
    return this._now ? new this._dateClass(this._now).toISOString() : new this._dateClass().toISOString();
  }

  setTime(isoString: string): void {
    this._now = isoString;
  }
}

class StubbedDate extends Date {
  constructor(isoString?: string) {
    super(isoString || "1970-01-01T00:00:00Z");
    this._time = this.getTime();
  }

  private readonly _time: number;

  toISOString() {
    return new Date(this._time).toISOString();
  }
}
