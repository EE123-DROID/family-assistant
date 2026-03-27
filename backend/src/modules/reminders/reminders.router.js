import { Router } from "express";
import { z } from "zod";
import {
  createReminder,
  deleteReminder,
  listDueReminders,
  listReminders,
  updateReminder,
} from "./reminders.service.js";
import { fail, ok } from "../../shared/http.js";

const router = Router();

const reminderSchema = z.object({
  title: z.string().min(1),
  content: z.string().optional(),
  date: z.string().optional(),
  remindAt: z.string().optional(),
  type: z.enum(["info", "warning"]).default("info"),
  channel: z.string().optional(),
  spokenAt: z.string().nullable().optional(),
});

router.get("/", async (req, res) => {
  const reminders = await listReminders({
    fromDate: req.query.fromDate,
    toDate: req.query.toDate,
  });
  ok(res, reminders);
});

router.post("/", async (req, res) => {
  const parsed = reminderSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, "Invalid reminder payload", 400, parsed.error.flatten());
  }

  const reminder = await createReminder(parsed.data);
  return ok(res, reminder, 201);
});

router.patch("/:id", async (req, res) => {
  const parsed = reminderSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return fail(res, "Invalid reminder payload", 400, parsed.error.flatten());
  }

  const reminder = await updateReminder(req.params.id, parsed.data);
  if (!reminder) {
    return fail(res, "Reminder not found", 404);
  }

  return ok(res, reminder);
});

router.delete("/:id", async (req, res) => {
  const deleted = await deleteReminder(req.params.id);
  if (!deleted) {
    return fail(res, "Reminder not found", 404);
  }

  return ok(res, { id: req.params.id });
});

router.get("/due", async (req, res) => {
  const due = await listDueReminders({
    now: req.query.now,
    autoAcknowledge: req.query.ack === "1",
  });
  return ok(res, due);
});

export default router;
