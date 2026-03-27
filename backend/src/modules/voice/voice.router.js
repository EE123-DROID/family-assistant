import { Router } from "express";
import { z } from "zod";
import { executeCommand, parseCommand } from "./voice.service.js";
import { fail, ok } from "../../shared/http.js";

const router = Router();

const schema = z.object({
  text: z.string().min(1),
});

router.post("/parse", async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, "Voice text is required", 400, parsed.error.flatten());
  }

  const result = await parseCommand(parsed.data.text);
  return ok(res, result);
});

router.post("/execute", async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, "Voice text is required", 400, parsed.error.flatten());
  }

  const result = await executeCommand(parsed.data.text);
  return ok(res, result, 201);
});

export default router;
