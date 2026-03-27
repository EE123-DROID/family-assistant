import { Router } from "express";
import { z } from "zod";
import { fail, ok } from "../../shared/http.js";
import {
  createCheckup,
  createFitnessPlan,
  createHealthMetric,
  createMedicalRecord,
  deleteCheckup,
  deleteFitnessPlan,
  deleteHealthMetric,
  deleteMedicalRecord,
  getHealthOverview,
  listCheckups,
  listFitnessPlans,
  listHealthMetrics,
  listMedicalRecords,
  updateCheckup,
  updateFitnessPlan,
  updateHealthMetric,
  updateMedicalRecord,
} from "./health.service.js";

const router = Router();

const metricSchema = z.object({
  member: z.string().min(1),
  date: z.string().optional(),
  weight: z.number().nonnegative(),
  heartRate: z.number().nonnegative(),
  bloodPressure: z.string().optional(),
});

const medicalSchema = z.object({
  member: z.string().min(1),
  date: z.string().optional(),
  hospital: z.string().min(1),
  department: z.string().optional(),
  diagnosis: z.string().min(1),
  doctor: z.string().optional(),
  notes: z.string().optional(),
});

const checkupSchema = z.object({
  member: z.string().min(1),
  date: z.string().optional(),
  type: z.string().optional(),
  hospital: z.string().optional(),
  result: z.string().optional(),
  notes: z.string().optional(),
});

const fitnessSchema = z.object({
  member: z.string().min(1),
  plan: z.string().min(1),
  frequency: z.string().optional(),
  progress: z.number().min(0).max(100).optional(),
});

function makeCrudRoutes(options) {
  const { path, list, create, update, remove, schema } = options;

  router.get(path, async (_req, res) => {
    ok(res, await list());
  });

  router.post(path, async (req, res) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, "Invalid payload", 400, parsed.error.flatten());
    }

    return ok(res, await create(parsed.data), 201);
  });

  router.patch(`${path}/:id`, async (req, res) => {
    const parsed = schema.partial().safeParse(req.body);
    if (!parsed.success) {
      return fail(res, "Invalid payload", 400, parsed.error.flatten());
    }

    const updated = await update(req.params.id, parsed.data);
    if (!updated) {
      return fail(res, "Record not found", 404);
    }

    return ok(res, updated);
  });

  router.delete(`${path}/:id`, async (req, res) => {
    const deleted = await remove(req.params.id);
    if (!deleted) {
      return fail(res, "Record not found", 404);
    }

    return ok(res, { id: req.params.id });
  });
}

router.get("/overview", async (_req, res) => {
  ok(res, await getHealthOverview());
});

makeCrudRoutes({
  path: "/metrics",
  list: listHealthMetrics,
  create: createHealthMetric,
  update: updateHealthMetric,
  remove: deleteHealthMetric,
  schema: metricSchema,
});

makeCrudRoutes({
  path: "/medical-records",
  list: listMedicalRecords,
  create: createMedicalRecord,
  update: updateMedicalRecord,
  remove: deleteMedicalRecord,
  schema: medicalSchema,
});

makeCrudRoutes({
  path: "/checkups",
  list: listCheckups,
  create: createCheckup,
  update: updateCheckup,
  remove: deleteCheckup,
  schema: checkupSchema,
});

makeCrudRoutes({
  path: "/fitness-plans",
  list: listFitnessPlans,
  create: createFitnessPlan,
  update: updateFitnessPlan,
  remove: deleteFitnessPlan,
  schema: fitnessSchema,
});

export default router;
