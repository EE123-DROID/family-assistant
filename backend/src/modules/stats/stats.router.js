import { Router } from "express";
import { getDashboardStats } from "./stats.service.js";
import { ok } from "../../shared/http.js";

const router = Router();

router.get("/dashboard", async (_req, res) => {
  const stats = await getDashboardStats();
  ok(res, stats);
});

export default router;
