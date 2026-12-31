import { Router } from "express";
import type { Request, Response } from "express";
import { Clock } from "../infrastructure/clock.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json({ status: "ok" });
});

function makeTimeHandler(clock: Clock) {
  return (_req: Request, res: Response) => {
    res.json({ now: clock.now() });
  };
}

router.get("/time", makeTimeHandler(Clock.create()));

export { makeTimeHandler };
export default router;
