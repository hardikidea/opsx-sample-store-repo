const TRUTHY_VALUES = new Set(["true", "1", "yes", "on"]);

export class HttpsGuard {
  static create() {
    return new HttpsGuard(process.env.NODE_ENV, process.env.FORCE_HTTPS);
  }

  static createNull(nodeEnv = "development", forceHttps?: string) {
    return new HttpsGuard(nodeEnv, forceHttps);
  }

  private readonly _nodeEnv: string | undefined;
  private readonly _forceHttps: string | undefined;

  constructor(nodeEnv?: string, forceHttps?: string) {
    this._nodeEnv = nodeEnv;
    this._forceHttps = forceHttps;
  }

  ensure(): void {
    const forceHttps = this._forceHttps;
    if (this._nodeEnv === "production" && !TRUTHY_VALUES.has(forceHttps ?? "")) {
      throw new Error("FORCE_HTTPS is required in production");
    }
  }
}

export function ensureProductionHttps(): void {
  HttpsGuard.create().ensure();
}
