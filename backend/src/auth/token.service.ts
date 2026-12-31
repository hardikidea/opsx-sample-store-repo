import { sign, verify, type JwtPayload, type SignOptions, type Secret } from "jsonwebtoken";
import { createHash, randomBytes, timingSafeEqual } from "crypto";

const ACCESS_TOKEN_TTL = "8h";
const REFRESH_TOKEN_BYTES = 32;

export interface AccessTokenPayload {
  sub: string;
  roles: string[];
  permissions: string[];
  mfaVerified?: boolean;
}

export class TokenService {
  private readonly secret: string;

  constructor() {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error("JWT_SECRET is required");
    }
    this.secret = secret;
  }

  issueAccessToken(
    payload: AccessTokenPayload,
    options?: { expiresIn?: string }
  ): string {
    const signOptions: SignOptions = {
      expiresIn: (options?.expiresIn ?? ACCESS_TOKEN_TTL) as SignOptions["expiresIn"],
      algorithm: "HS256",
    };
    return sign(payload, this.secret as Secret, signOptions);
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    const decoded = verify(token, this.secret, {
      algorithms: ["HS256"],
    }) as JwtPayload & AccessTokenPayload;
    return {
      sub: decoded.sub,
      roles: decoded.roles ?? [],
      permissions: decoded.permissions ?? [],
      ...(decoded.mfaVerified !== undefined ? { mfaVerified: decoded.mfaVerified } : {}),
    };
  }

  issueRefreshToken(): string {
    return randomBytes(REFRESH_TOKEN_BYTES).toString("hex");
  }

  async hashRefreshToken(token: string): Promise<string> {
    return createHash("sha256").update(token).digest("hex");
  }

  async compareRefreshToken(token: string, hash: string): Promise<boolean> {
    const expected = createHash("sha256").update(token).digest("hex");
    if (expected.length !== hash.length) {
      return false;
    }
    return timingSafeEqual(Buffer.from(expected), Buffer.from(hash));
  }
}
