import { NextFunction, Response } from "express";
import { AuthRequest } from "./types.js";
import { hasAllPermissions } from "./permission-matching.js";

export function requirePermissions(permissions: string[]) {
  return (_req: AuthRequest, res: Response, next: NextFunction) => {
    if (!_req.user) {
      return res.status(401).json({ error: "authentication required" });
    }

    if (!hasAllPermissions(permissions, _req.user.permissions)) {
      return res.status(403).json({ error: "forbidden" });
    }

    next();
  };
}
