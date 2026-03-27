import { Router } from "express";
import { z } from "zod";
import { fail, ok } from "../../shared/http.js";
import {
  createKnowledgeArticle,
  listKnowledgeArticles,
  searchKnowledgeArticles,
} from "./knowledge.service.js";

const router = Router();

const articleSchema = z.object({
  scene: z.string().optional(),
  title: z.string().min(1),
  content: z.string().min(1),
  tags: z.array(z.string()).optional(),
});

router.get("/articles", async (_req, res) => {
  ok(res, await listKnowledgeArticles());
});

router.post("/articles", async (req, res) => {
  const parsed = articleSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, "Invalid payload", 400, parsed.error.flatten());
  return ok(res, await createKnowledgeArticle(parsed.data), 201);
});

router.get("/search", async (req, res) => {
  const query = String(req.query.q ?? "");
  ok(res, await searchKnowledgeArticles(query));
});

export default router;
