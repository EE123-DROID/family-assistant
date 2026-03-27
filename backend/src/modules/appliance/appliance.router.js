import { Router } from "express";
import { z } from "zod";
import { fail, ok } from "../../shared/http.js";
import {
  createApplianceItem,
  createFurnitureItem,
  createInvoice,
  createMaintenanceRecord,
  deleteApplianceItem,
  deleteFurnitureItem,
  deleteInvoice,
  deleteMaintenanceRecord,
  getApplianceOverview,
  listApplianceItems,
  listFurnitureItems,
  listInvoices,
  listMaintenanceRecords,
  updateApplianceItem,
  updateFurnitureItem,
  updateInvoice,
  updateMaintenanceRecord,
} from "./appliance.service.js";

const router = Router();

const furnitureSchema = z.object({
  name: z.string().min(1),
  category: z.string().optional(),
  brand: z.string().optional(),
  purchaseDate: z.string().optional(),
  price: z.number().nonnegative(),
  warranty: z.string().optional(),
  status: z.string().optional(),
});

const applianceSchema = z.object({
  name: z.string().min(1),
  category: z.string().optional(),
  model: z.string().optional(),
  purchaseDate: z.string().optional(),
  price: z.number().nonnegative(),
  warranty: z.string().optional(),
  nextMaintenance: z.string().optional(),
  status: z.string().optional(),
});

const maintenanceSchema = z.object({
  item: z.string().min(1),
  type: z.string().optional(),
  date: z.string().optional(),
  cost: z.number().nonnegative().optional(),
  provider: z.string().optional(),
  notes: z.string().optional(),
});

const invoiceSchema = z.object({
  item: z.string().min(1),
  seller: z.string().optional(),
  date: z.string().optional(),
  amount: z.number().nonnegative(),
  invoiceNo: z.string().optional(),
  type: z.string().optional(),
});

function bindCrud(path, schema, list, create, update, remove) {
  router.get(path, async (_req, res) => {
    ok(res, await list());
  });

  router.post(path, async (req, res) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, "Invalid payload", 400, parsed.error.flatten());
    return ok(res, await create(parsed.data), 201);
  });

  router.patch(`${path}/:id`, async (req, res) => {
    const parsed = schema.partial().safeParse(req.body);
    if (!parsed.success) return fail(res, "Invalid payload", 400, parsed.error.flatten());
    const updated = await update(req.params.id, parsed.data);
    if (!updated) return fail(res, "Record not found", 404);
    return ok(res, updated);
  });

  router.delete(`${path}/:id`, async (req, res) => {
    const deleted = await remove(req.params.id);
    if (!deleted) return fail(res, "Record not found", 404);
    return ok(res, { id: req.params.id });
  });
}

router.get("/overview", async (_req, res) => {
  ok(res, await getApplianceOverview());
});

bindCrud("/furniture", furnitureSchema, listFurnitureItems, createFurnitureItem, updateFurnitureItem, deleteFurnitureItem);
bindCrud("/appliances", applianceSchema, listApplianceItems, createApplianceItem, updateApplianceItem, deleteApplianceItem);
bindCrud("/maintenance", maintenanceSchema, listMaintenanceRecords, createMaintenanceRecord, updateMaintenanceRecord, deleteMaintenanceRecord);
bindCrud("/invoices", invoiceSchema, listInvoices, createInvoice, updateInvoice, deleteInvoice);

export default router;
