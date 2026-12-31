import { Request } from "express";

export interface AuthRequest extends Request {
  user?: {
    sub: string;
    roles: string[];
    permissions: string[];
    mfaVerified?: boolean;
  };
}
