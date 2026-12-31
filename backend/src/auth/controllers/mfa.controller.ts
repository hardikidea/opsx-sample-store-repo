import { Request, Response } from "express";
import { AuthRequest } from "../middleware/types.js";
import { MfaService } from "../services/mfa.service.js";

export class MfaController {
  private readonly mfaService: MfaService;

  constructor(mfaService: MfaService) {
    this.mfaService = mfaService;
  }

  enroll = async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ error: "authentication required" });
      return;
    }

    try {
      const result = await this.mfaService.enrollMfa(req.user.sub);
      res.status(200).json({
        secret: result.secret,
        recoveryCodes: result.recoveryCodes,
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "MFA already enrolled") {
        res.status(409).json({ error: "MFA already enrolled" });
        return;
      }
      res.status(500).json({ error: "enrollment failed" });
    }
  };

  verify = async (req: Request, res: Response): Promise<void> => {
    const { code } = req.body as { code: string };
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      res.status(401).json({ error: "authentication required" });
      return;
    }

    try {
      const result = await this.mfaService.verifyMfaCode(authReq.user.sub, code);
      if (result.success) {
        res.status(200).json({ ok: true });
      } else {
        res.status(401).json({ error: "invalid MFA code" });
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "MFA not enrolled") {
        res.status(409).json({ error: "MFA not enrolled" });
        return;
      }
      res.status(500).json({ error: "verification failed" });
    }
  };
}
