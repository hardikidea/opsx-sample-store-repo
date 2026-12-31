import { NextFunction, Response } from "express";
import { AuthRequest } from "./types.js";
import { hasAllRoles } from "./permission-matching.js";

export function requireAllRoles(roles: string[]) {
  return (_req: AuthRequest, res: Response, next: NextFunction) => {
    if (!_req.user) {
      return res.status(401).json({ error: "authentication required" });
    }

    if (!hasAllRoles(roles, _req.user.roles)) {
      return res.status(403).json({ error: "forbidden" });
    }

    next();
  };
}
