import { NextFunction, Response } from "express";
import { AuthRequest } from "./types.js";
import { hasRole } from "./permission-matching.js";

export function requireRole(allowedRoles: string[]) {
  return (_req: AuthRequest, res: Response, next: NextFunction) => {
    const user = _req.user;
    if (!user) {
      return res.status(401).json({ error: "authentication required" });
    }

    if (!allowedRoles.some((r) => hasRole(r, user.roles))) {
      return res.status(403).json({ error: "forbidden" });
    }

    next();
  };
}
