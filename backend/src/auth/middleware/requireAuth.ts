import { NextFunction, Response } from "express";
import { TokenService } from "../token.service.js";
import { AuthRequest } from "./types.js";

export function requireAuth(tokenService: TokenService) {
  return (_req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = _req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "missing or invalid authorization header" });
    }

    const token = authHeader.slice(7);
    try {
      const payload = tokenService.verifyAccessToken(token);
      _req.user = {
        sub: payload.sub,
        roles: payload.roles ?? [],
        permissions: payload.permissions ?? [],
        ...(payload.mfaVerified !== undefined
          ? { mfaVerified: payload.mfaVerified }
          : {}),
      };
      next();
    } catch {
      return res.status(401).json({ error: "invalid or expired token" });
    }
  };
}
