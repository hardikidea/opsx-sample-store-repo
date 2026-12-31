import { Request } from "express";

export interface AuthRequest extends Request {
  user?: { sub: string; role: string; mfaVerified?: boolean };
}
