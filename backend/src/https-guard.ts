const TRUTHY_VALUES = new Set(["true", "1", "yes", "on"]);

export function ensureProductionHttps(): void {
  const forceHttps = process.env.FORCE_HTTPS;
  if (process.env.NODE_ENV === "production" && !TRUTHY_VALUES.has(forceHttps)) {
    throw new Error("FORCE_HTTPS is required in production");
  }
}
