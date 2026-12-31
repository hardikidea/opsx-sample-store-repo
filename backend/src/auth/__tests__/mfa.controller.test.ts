import { describe, it, expect, beforeEach } from "vitest";
import { MfaController } from "../controllers/mfa.controller.js";
import { MfaService } from "../services/mfa.service.js";

class FailingMfaService {
  async enrollMfa() {
    throw new Error("db error");
  }
  async verifyMfaCode() {
    throw new Error("db error");
  }
}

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

describe("MfaController unit (error paths)", () => {
  let controller: MfaController;

  beforeEach(() => {
    controller = new MfaController(new FailingMfaService() as any);
  });

  it("enroll returns 500 on service failure", async () => {
    const req: any = { user: { sub: "user-1" } };
    const res = jsonRes();
    await controller.enroll(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("verify returns 500 on service failure", async () => {
    const req: any = { user: { sub: "user-1" }, body: { code: "123456" } };
    const res = jsonRes();
    await controller.verify(req, res);
    expect(res.statusCode).toBe(500);
  });
});

describe("MfaController unit (no user)", () => {
  it("enroll returns 401 when no user", async () => {
    const controller = new MfaController(new FailingMfaService() as any);
    const req: any = {};
    const res = jsonRes();
    await controller.enroll(req, res);
    expect(res.statusCode).toBe(401);
  });

  it("verify returns 401 when no user", async () => {
    const controller = new MfaController(new FailingMfaService() as any);
    const req: any = { body: { code: "123456" } };
    const res = jsonRes();
    await controller.verify(req, res);
    expect(res.statusCode).toBe(401);
  });
});
