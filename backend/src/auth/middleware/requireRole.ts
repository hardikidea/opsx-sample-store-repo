import { NextFunction, Response } from "express";
import { AuthRequest } from "./types.js";

export function requireRole(allowedRoles: string[]) {
  return (_req: AuthRequest, res: Response, next: NextFunction) => {
    if (!_req.user) {
      return res.status(401).json({ error: "authentication required" });
    }

    if (!allowedRoles.includes(_req.user.role)) {
      return res.status(403).json({ error: "forbidden" });
    }

    next();
  };
}
