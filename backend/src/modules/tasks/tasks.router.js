import { Router } from "express";
import { z } from "zod";
import { createTask, listTasks, removeTask, updateTask } from "./tasks.service.js";
import { DOMAIN_CATEGORIES, TASK_PRIORITY, TASK_STATUS } from "../../shared/constants.js";
import { fail, ok } from "../../shared/http.js";

const router = Router();

const taskInputSchema = z.object({
  title: z.string().min(1),
  category: z.enum(DOMAIN_CATEGORIES).default("other"),
  status: z.enum(TASK_STATUS).default("todo"),
  priority: z.enum(TASK_PRIORITY).default("medium"),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
});

const taskUpdateSchema = taskInputSchema.partial();

router.get("/", async (req, res) => {
  const tasks = await listTasks({
    category: req.query.category,
    status: req.query.status,
  });
  ok(res, tasks);
});

router.post("/", async (req, res) => {
  const parsed = taskInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, "Invalid task payload", 400, parsed.error.flatten());
  }

  const task = await createTask(parsed.data);
  return ok(res, task, 201);
});

router.patch("/:id", async (req, res) => {
  const parsed = taskUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, "Invalid task update payload", 400, parsed.error.flatten());
  }

  const task = await updateTask(req.params.id, parsed.data);
  if (!task) {
    return fail(res, "Task not found", 404);
  }

  return ok(res, task);
});

router.delete("/:id", async (req, res) => {
  const removed = await removeTask(req.params.id);
  if (!removed) {
    return fail(res, "Task not found", 404);
  }

  return ok(res, { id: req.params.id });
});

export default router;
