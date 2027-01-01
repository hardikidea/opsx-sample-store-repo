import { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";

// Approved design (design.md:15-16): helmet for CSP + standard security headers,
// cors for CORS (preflight, origin reflection, Vary: Origin).
//
// Configuration is validated inside the factory so a production boot without
// CORS_ORIGINS fails fast at startup (spec.md:31-36) rather than silently
// degrading per-request.
export function securityHeaders() {
  const isProduction = process.env.NODE_ENV === "production";
  const allowedOrigin = process.env.CORS_ORIGINS;

  if (isProduction && !allowedOrigin) {
    throw new Error(
      "Missing required configuration: CORS_ORIGINS must be set when NODE_ENV=production",
    );
  }

  const connectOrigin = isProduction ? (allowedOrigin ?? "'none'") : "ws://localhost:5173 http://localhost:5173";

  const helmetMiddleware = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: isProduction ? ["'self'"] : ["'self'", "'unsafe-eval'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'", connectOrigin],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    // HSTS only in production (helmet emits it on TLS/forwarded-proto requests).
    strictTransportSecurity: isProduction
      ? { maxAge: 31536000, includeSubDomains: true }
      : false,
    referrerPolicy: { policy: "no-referrer" },
    xFrameOptions: { action: "deny" },
  });

  const corsMiddleware = cors({
    origin: (origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || origin !== allowedOrigin) {
        return cb(null, false);
      }
      return cb(null, true);
    },
    credentials: true,
  });

  return (req: Request, res: Response, next: NextFunction) => {
    helmetMiddleware(req, res, (helmetErr) => {
      if (helmetErr) {
        return next(helmetErr);
      }
      corsMiddleware(req, res, (corsErr) => {
        if (corsErr) {
          return next(corsErr);
        }
        next();
      });
    });
  };
}
