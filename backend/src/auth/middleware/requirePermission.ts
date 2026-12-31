import { NextFunction, Response } from "express";
import { AuthRequest } from "./types.js";
import { hasPermission } from "./permission-matching.js";

export function requirePermission(permission: string) {
  return (_req: AuthRequest, res: Response, next: NextFunction) => {
    if (!_req.user) {
      return res.status(401).json({ error: "authentication required" });
    }

    if (!hasPermission(permission, _req.user.permissions)) {
      return res.status(403).json({ error: "forbidden" });
    }

    next();
  };
}
