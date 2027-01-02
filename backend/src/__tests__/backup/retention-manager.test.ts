import { describe, it, expect } from "vitest";
import { Clock } from "../../infrastructure/clock.js";
import {
  RetentionManager,
  type BackupFile,
  type GfsPolicy,
} from "../../backup/retention-manager.js";

const NOW = "2027-01-02T12:00:00.000Z";

function file(path: string, iso: string): BackupFile {
  return { path, createdAt: new Date(iso) };
}

function managerWith(clock: Clock): RetentionManager {
  return RetentionManager.createNull(clock);
}

const defaultPolicy: GfsPolicy = { daily: 7, weekly: 4, monthly: 12 };

describe("RetentionManager.prune", () => {
  it("prunes nothing and keeps everything when there are no files", async () => {
    const manager = managerWith(Clock.createNull(NOW));

    const result = await manager.prune([], defaultPolicy);

    expect(result.pruned).toEqual([]);
    expect(result.kept).toEqual([]);
  });

  it("keeps all files within the retention windows", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("a.sql", "2027-01-02T10:00:00.000Z"),
      file("b.sql", "2027-01-01T10:00:00.000Z"),
      file("c.sql", "2026-12-28T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, defaultPolicy);

    expect(result.pruned).toEqual([]);
    expect(result.kept).toEqual(["c.sql", "b.sql", "a.sql"]);
  });

  it("keeps only the latest file per day within the daily window", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("old-jan2.sql", "2027-01-02T09:00:00.000Z"),
      file("new-jan2.sql", "2027-01-02T11:00:00.000Z"),
      file("jan1.sql", "2027-01-01T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, defaultPolicy);

    expect(result.kept).toContain("new-jan2.sql");
    expect(result.kept).toContain("jan1.sql");
    expect(result.pruned).toContain("old-jan2.sql");
  });

  it("keeps only the latest file of the month when monthly is the only tier", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("jan1.sql", "2027-01-01T10:00:00.000Z"),
      file("jan2.sql", "2027-01-02T10:00:00.000Z"),
      file("dec30.sql", "2026-12-30T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, { daily: 0, weekly: 0, monthly: 1 });

    expect(result.kept).toEqual(["jan2.sql"]);
    expect(result.pruned).toEqual(["dec30.sql", "jan1.sql"]);
  });

  it("keeps only today's latest file when daily is the only tier", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("jan2.sql", "2027-01-02T10:00:00.000Z"),
      file("jan1.sql", "2027-01-01T10:00:00.000Z"),
      file("dec30.sql", "2026-12-30T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, { daily: 1, weekly: 0, monthly: 0 });

    expect(result.kept).toEqual(["jan2.sql"]);
    expect(result.pruned).toEqual(["dec30.sql", "jan1.sql"]);
  });

  it("keeps only this week's latest file when weekly is the only tier", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("jan2.sql", "2027-01-02T10:00:00.000Z"),
      file("jan1.sql", "2027-01-01T10:00:00.000Z"),
      file("dec28.sql", "2026-12-28T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, { daily: 0, weekly: 1, monthly: 0 });

    expect(result.kept).toEqual(["jan2.sql"]);
    expect(result.pruned).toEqual(["dec28.sql", "jan1.sql"]);
  });

  it("keeps the bucket boundary file at the start of a daily bucket", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [file("boundary.sql", "2027-01-02T00:00:00.000Z")];

    const result = await manager.prune(files, { daily: 1, weekly: 0, monthly: 0 });

    expect(result.kept).toEqual(["boundary.sql"]);
    expect(result.pruned).toEqual([]);
  });

  it("keeps a file at the end of a daily bucket when it is the latest overall", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [file("after.sql", "2027-01-03T00:00:00.000Z")];

    const result = await manager.prune(files, { daily: 1, weekly: 0, monthly: 0 });

    // after.sql is the latest overall, so the safety guard keeps it even though
    // it falls outside the daily bucket.
    expect(result.kept).toEqual(["after.sql"]);
    expect(result.pruned).toEqual([]);
  });

  it("never deletes the latest file overall", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("old.sql", "2025-01-01T10:00:00.000Z"),
      file("latest.sql", "2027-01-02T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, defaultPolicy);

    expect(result.pruned).not.toContain("latest.sql");
    expect(result.kept).toContain("latest.sql");
    expect(result.pruned).toContain("old.sql");
  });

  it("never deletes the latest overall even when every tier is zero", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [file("a.sql", "2027-01-02T10:00:00.000Z")];

    const result = await manager.prune(files, { daily: 0, weekly: 0, monthly: 0 });

    expect(result.pruned).toEqual([]);
    expect(result.kept).toEqual(["a.sql"]);
  });

  it("keeps the latest overall when it falls outside every retention bucket", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("old.sql", "2025-01-01T10:00:00.000Z"),
      file("latest.sql", "2027-01-02T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, { daily: 0, weekly: 0, monthly: 0 });

    expect(result.pruned).toEqual(["old.sql"]);
    expect(result.kept).toEqual(["latest.sql"]);
  });

  it("kept and pruned lists are sorted oldest to newest", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("c.sql", "2027-01-02T10:00:00.000Z"),
      file("a.sql", "2027-01-01T10:00:00.000Z"),
      file("b.sql", "2026-12-30T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, defaultPolicy);

    expect(result.kept).toEqual(["b.sql", "a.sql", "c.sql"]);
  });

  it("treats daily bucket start as inclusive and end as exclusive", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("start.sql", "2027-01-02T00:00:00.000Z"),
      file("end.sql", "2027-01-03T00:00:00.000Z"),
    ];

    const result = await manager.prune(files, { daily: 1, weekly: 0, monthly: 0 });

    // start.sql is within [Jan 2, Jan 3) → kept; end.sql is at the exclusive
    // end → not in this bucket (but it is the latest overall, so kept anyway).
    expect(result.kept).toContain("start.sql");
    expect(result.kept).toContain("end.sql");
  });

  it("keeps a file at the monthly start boundary", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [file("month-start.sql", "2027-01-01T00:00:00.000Z")];

    const result = await manager.prune(files, { daily: 0, weekly: 0, monthly: 1 });

    expect(result.kept).toEqual(["month-start.sql"]);
    expect(result.pruned).toEqual([]);
  });

  it("rolls back to December when pruning the month before January", async () => {
    const manager = managerWith(Clock.createNull(NOW));
    const files = [
      file("jan.sql", "2027-01-15T10:00:00.000Z"),
      file("dec.sql", "2026-12-15T10:00:00.000Z"),
      file("nov.sql", "2026-11-15T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, { daily: 0, weekly: 0, monthly: 2 });

    expect(result.kept).toEqual(["dec.sql", "jan.sql"]);
    expect(result.pruned).toEqual(["nov.sql"]);
  });

  it("weekly tier keeps only this week's latest and prunes last week's", async () => {
    const manager = managerWith(Clock.createNull("2027-01-02T12:00:00.000Z"));
    // 2027-01-02 is a Saturday. Last week's Saturday was 2026-12-26.
    const files = [
      file("this-week.sql", "2027-01-02T10:00:00.000Z"),
      file("last-week.sql", "2026-12-26T10:00:00.000Z"),
    ];

    const result = await manager.prune(files, { daily: 0, weekly: 1, monthly: 0 });

    expect(result.kept).toEqual(["this-week.sql"]);
    expect(result.pruned).toEqual(["last-week.sql"]);
  });

  it("weekly tier with zero weekly keeps nothing from the weekly bucket", async () => {
    const manager = managerWith(Clock.createNull("2027-01-02T12:00:00.000Z"));
    const files = [file("a.sql", "2027-01-02T10:00:00.000Z")];

    const result = await manager.prune(files, { daily: 0, weekly: 0, monthly: 0 });

    // latest-overall guard keeps the single file even with all tiers zero.
    expect(result.kept).toEqual(["a.sql"]);
    expect(result.pruned).toEqual([]);
  });
});
