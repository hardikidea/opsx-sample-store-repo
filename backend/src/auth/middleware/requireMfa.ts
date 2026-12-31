import { NextFunction, Response } from "express";
import { AuthRequest } from "./types.js";

export function requireMfa() {
  return (_req: AuthRequest, res: Response, next: NextFunction) => {
    if (!_req.user) {
      return res.status(401).json({ error: "authentication required" });
    }

    // MFA verification is tracked on the user object during login
    if (!_req.user.mfaVerified) {
      return res.status(403).json({ error: "MFA verification required" });
    }

    next();
  };
}
