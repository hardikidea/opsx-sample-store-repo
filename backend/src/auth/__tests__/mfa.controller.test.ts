import { describe, it, expect, beforeEach } from "vitest";
import { MfaController } from "../controllers/mfa.controller.js";
import { MfaService } from "../services/mfa.service.js";
import { InMemoryMfaRepository } from "./in-memory-mfa.repository.js";

function jsonRes() {
  let statusCode = 200;
  let body: any = null;
  return {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: any) {
      body = payload;
      return this;
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
  } as any;
}

describe("MfaController", () => {
  let repo: InMemoryMfaRepository;
  let service: MfaService;
  let controller: MfaController;

  beforeEach(() => {
    repo = new InMemoryMfaRepository();
    service = MfaService.createNull(repo);
    controller = new MfaController(service);
  });

  describe("enroll", () => {
    it("returns 401 when no user", async () => {
      const req: any = {};
      const res = jsonRes();
      await controller.enroll(req, res);
      expect(res.statusCode).toBe(401);
    });

    it("enrolls MFA and returns secret and recovery codes", async () => {
      const req: any = { user: { sub: "user-1" } };
      const res = jsonRes();
      await controller.enroll(req, res);
      expect(res.statusCode).toBe(200);
      expect(res.body.secret).toBeDefined();
      expect(res.body.recoveryCodes.length).toBe(8);
    });

    it("returns 409 when MFA already enrolled", async () => {
      await service.enrollMfa("user-1");
      const req: any = { user: { sub: "user-1" } };
      const res = jsonRes();
      await controller.enroll(req, res);
      expect(res.statusCode).toBe(409);
      expect(res.body.error).toBe("MFA already enrolled");
    });
  });

  describe("verify", () => {
    it("returns 401 when no user", async () => {
      const req: any = { body: { code: "123456" } };
      const res = jsonRes();
      await controller.verify(req, res);
      expect(res.statusCode).toBe(401);
    });

    it("verifies a valid MFA code", async () => {
      await service.enrollMfa("user-1");
      const req: any = { user: { sub: "user-1" }, body: { code: "123456" } };
      const res = jsonRes();
      await controller.verify(req, res);
      expect(res.statusCode).toBe(200);
      expect(res.body.ok).toBe(true);
    });

    it("returns 401 for an invalid MFA code", async () => {
      await service.enrollMfa("user-1");
      const req: any = { user: { sub: "user-1" }, body: { code: "000000" } };
      const res = jsonRes();
      await controller.verify(req, res);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("invalid MFA code");
    });

    it("returns 409 when MFA not enrolled", async () => {
      const req: any = { user: { sub: "user-1" }, body: { code: "123456" } };
      const res = jsonRes();
      await controller.verify(req, res);
      expect(res.statusCode).toBe(409);
      expect(res.body.error).toBe("MFA not enrolled");
    });
  });
});
