import {
  sign,
  verify,
  type JwtPayload,
  type SignOptions,
  type Secret,
} from "jsonwebtoken";
import {
  createHash,
  randomBytes,
  timingSafeEqual,
  type Hash,
} from "crypto";

export interface Crypto {
  randomBytes(bytes: number): Buffer;
  createHash(algorithm: string): Hash;
  timingSafeEqual(a: Buffer, b: Buffer): boolean;
}

export interface Jwt {
  sign(
    payload: object,
    secret: string | Buffer,
    options?: SignOptions
  ): string;
  verify(
    token: string,
    secret: string | Buffer,
    options?: { algorithms: string[] }
  ): JwtPayload;
}

const ACCESS_TOKEN_TTL = "8h";
const REFRESH_TOKEN_BYTES = 32;

export interface AccessTokenPayload {
  sub: string;
  roles: string[];
  permissions: string[];
  mfaVerified?: boolean;
}

export class TokenService {
  static create() {
    return new TokenService(
      requiredSecret(),
      { randomBytes, createHash, timingSafeEqual },
      { sign, verify }
    );
  }

  static createNull(
    secret = "test-secret-key-do-not-use-in-production"
  ): TokenService {
    return new TokenService(secret, new StubbedCrypto(), new StubbedJwt());
  }

  private readonly _secret: string;
  private readonly _crypto: Crypto;
  private readonly _jwt: Jwt;

  constructor(secret: string, crypto: Crypto, jwt: Jwt) {
    this._secret = secret;
    this._crypto = crypto;
    this._jwt = jwt;
  }

  issueAccessToken(
    payload: AccessTokenPayload,
    options?: { expiresIn?: string }
  ): string {
    const signOptions: SignOptions = {
      expiresIn: (options?.expiresIn ?? ACCESS_TOKEN_TTL) as SignOptions["expiresIn"],
      algorithm: "HS256",
    };
    return this._jwt.sign(payload, this._secret as Secret, signOptions);
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    const decoded = this._jwt.verify(token, this._secret, {
      algorithms: ["HS256"],
    }) as JwtPayload & AccessTokenPayload;
    return {
      sub: decoded.sub,
      roles: decoded.roles ?? [],
      permissions: decoded.permissions ?? [],
      ...(decoded.mfaVerified !== undefined
        ? { mfaVerified: decoded.mfaVerified }
        : {}),
    };
  }

  issueRefreshToken(): string {
    return this._crypto.randomBytes(REFRESH_TOKEN_BYTES).toString("hex");
  }

  async hashRefreshToken(token: string): Promise<string> {
    return this._crypto.createHash("sha256").update(token).digest("hex");
  }

  async compareRefreshToken(token: string, hash: string): Promise<boolean> {
    const expected = this._crypto.createHash("sha256").update(token).digest("hex");
    if (expected.length !== hash.length) {
      return false;
    }
    return this._crypto.timingSafeEqual(
      Buffer.from(expected),
      Buffer.from(hash)
    );
  }
}

function requiredSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is required");
  }
  return secret;
}

// Embedded stubs - live in production code alongside the wrapper
let _randomByteCounter = 0;

const _stubbedTokens = new Map<
  string,
  { secret: string; payload: string; expiresAt?: number }
>();

class StubbedCrypto implements Crypto {
  randomBytes(bytes: number): Buffer {
    const buf = Buffer.alloc(bytes);
    for (let i = 0; i < bytes; i++) {
      buf[i] = (_randomByteCounter++ + i) % 256;
    }
    return buf;
  }

  createHash(algorithm: string): Hash {
    return {
      update(data: string) {
        return {
          digest(encoding: string): string {
            return `stubbed-hash:${data}`;
          },
        } as unknown as Hash;
      },
    } as unknown as Hash;
  }

  timingSafeEqual(a: Buffer, b: Buffer): boolean {
    return a.equals(b);
  }
}

class StubbedJwt implements Jwt {
  sign(
    payload: object,
    secret: string | Buffer,
    options?: SignOptions
  ): string {
    const secretStr = typeof secret === "string" ? secret : secret.toString();
    const payloadStr = JSON.stringify(payload);

    let expiresAt: number | undefined;
    if (options?.expiresIn) {
      const match = String(options.expiresIn).match(
        /^(-?)(\d+)(ms|s|m|h|d)$/
      );
      if (match) {
        const [, neg, val, unit] = match;
        const num = parseInt(val, 10);
        const mult =
          unit === "ms"
            ? 1
            : unit === "s"
              ? 1000
              : unit === "m"
                ? 60000
                : unit === "h"
                  ? 3600000
                  : 86400000;
        const offset = (neg === "-" ? -1 : 1) * num * mult;
        expiresAt = Date.now() + offset;
      }
    }

    const token = `stubbed-token:${payloadStr}`;
    _stubbedTokens.set(token, { secret: secretStr, payload: payloadStr, expiresAt });
    return token;
  }

  verify(
    token: string,
    secret: string | Buffer,
    _options?: { algorithms: string[] }
  ): JwtPayload {
    if (!token.startsWith("stubbed-token:")) {
      throw new Error("invalid token");
    }
    const secretStr = typeof secret === "string" ? secret : secret.toString();
    const record = _stubbedTokens.get(token);
    if (!record || record.secret !== secretStr) {
      throw new Error("invalid token");
    }
    if (record.expiresAt !== undefined && Date.now() > record.expiresAt) {
      throw new Error("token expired");
    }
    return JSON.parse(record.payload) as JwtPayload;
  }
}
