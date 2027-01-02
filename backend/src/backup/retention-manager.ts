import { Clock } from "../infrastructure/clock.js";

export interface GfsPolicy {
  daily: number;
  weekly: number;
  monthly: number;
}

export interface BackupFile {
  path: string;
  createdAt: Date;
}

export interface PrunedResult {
  pruned: string[];
  kept: string[];
}

export class RetentionManager {
  private readonly _clock: Clock;

  private constructor(clock: Clock) {
    this._clock = clock;
  }

  static create(): RetentionManager {
    return new RetentionManager(Clock.create());
  }

  static createNull(clock: Clock): RetentionManager {
    return new RetentionManager(clock);
  }

  async prune(files: ReadonlyArray<BackupFile>, policy: GfsPolicy): Promise<PrunedResult> {
    const now = new Date(this._clock.now());
    const keep = new Set<string>();
    const ordered = [...files].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );

    // Never delete the latest file overall, regardless of retention tier.
    const latestOverall = ordered.at(-1);
    if (latestOverall !== undefined) {
      keep.add(latestOverall.path);
    }

    for (let offset = 0; offset < policy.daily; offset += 1) {
      const dayStart = startOfDay(addDays(now, -offset));
      const latest = latestInRange(ordered, dayStart, addDays(dayStart, 1));
      if (latest !== null) {
        keep.add(latest.path);
      }
    }

    for (let offset = 0; offset < policy.weekly; offset += 1) {
      const weekStart = addDays(startOfDay(now), -7 * (offset + 1));
      const weekEnd = addDays(startOfDay(addDays(now, -7 * offset)), 1);
      const latest = latestInRange(ordered, weekStart, weekEnd);
      if (latest !== null) {
        keep.add(latest.path);
      }
    }

    for (let offset = 0; offset < policy.monthly; offset += 1) {
      const monthStart = startOfMonth(addMonths(now, -offset));
      const monthEnd = startOfMonth(addMonths(now, -(offset - 1)));
      const latest = latestInRange(ordered, monthStart, monthEnd);
      if (latest !== null) {
        keep.add(latest.path);
      }
    }

    const pruned = ordered
      .filter((file) => !keep.has(file.path))
      .map((file) => file.path);
    const kept = ordered
      .filter((file) => keep.has(file.path))
      .map((file) => file.path);
    return { pruned, kept };
  }
}

function latestInRange(
  ordered: ReadonlyArray<BackupFile>,
  start: Date,
  end: Date,
): BackupFile | null {
  let latest: BackupFile | null = null;
  const startTime = start.getTime();
  const endTime = end.getTime();
  for (const file of ordered) {
    const time = file.createdAt.getTime();
    if (time >= startTime && time < endTime) {
      latest = file;
    }
  }
  return latest;
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function startOfMonth(date: Date): Date {
  const d = new Date(date);
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}
