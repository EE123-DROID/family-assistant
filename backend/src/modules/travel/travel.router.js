import { Router } from "express";
import { z } from "zod";
import { fail, ok } from "../../shared/http.js";
import {
  createTrip,
  deleteTrip,
  getTravelOverview,
  listTrips,
  updateTrip,
} from "./travel.service.js";

const router = Router();

const tripSchema = z.object({
  title: z.string().min(1),
  type: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  destination: z.string().min(1),
  budget: z.number().nonnegative().optional(),
  actualCost: z.number().nonnegative().optional(),
  status: z.enum(["upcoming", "done", "cancelled"]).optional(),
  notes: z.string().optional(),
});

router.get("/overview", async (_req, res) => {
  ok(res, await getTravelOverview());
});

router.get("/trips", async (req, res) => {
  ok(res, await listTrips({ status: req.query.status }));
});

router.post("/trips", async (req, res) => {
  const parsed = tripSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, "Invalid payload", 400, parsed.error.flatten());
  return ok(res, await createTrip(parsed.data), 201);
});

router.patch("/trips/:id", async (req, res) => {
  const parsed = tripSchema.partial().safeParse(req.body);
  if (!parsed.success) return fail(res, "Invalid payload", 400, parsed.error.flatten());
  const updated = await updateTrip(req.params.id, parsed.data);
  if (!updated) return fail(res, "Record not found", 404);
  return ok(res, updated);
});

router.delete("/trips/:id", async (req, res) => {
  const deleted = await deleteTrip(req.params.id);
  if (!deleted) return fail(res, "Record not found", 404);
  return ok(res, { id: req.params.id });
});

export default router;
