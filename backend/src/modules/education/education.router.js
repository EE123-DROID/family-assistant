import { Router } from "express";
import { z } from "zod";
import { fail, ok } from "../../shared/http.js";
import {
  createBook,
  createCourse,
  createEducationEvent,
  createEducationExpense,
  createToy,
  deleteBook,
  deleteCourse,
  deleteEducationEvent,
  deleteEducationExpense,
  deleteToy,
  getEducationOverview,
  listBooks,
  listCourses,
  listEducationEvents,
  listEducationExpenses,
  listToys,
  updateBook,
  updateCourse,
  updateEducationEvent,
  updateEducationExpense,
  updateToy,
} from "./education.service.js";

const router = Router();

const expenseSchema = z.object({
  date: z.string().optional(),
  category: z.string().min(1),
  amount: z.number().nonnegative(),
  description: z.string().optional(),
});

const courseSchema = z.object({
  name: z.string().min(1),
  type: z.string().optional(),
  cost: z.number().nonnegative(),
  frequency: z.string().optional(),
  progress: z.number().min(0).max(100).optional(),
});

const bookSchema = z.object({
  title: z.string().min(1),
  category: z.string().optional(),
  purchaseDate: z.string().optional(),
  price: z.number().nonnegative(),
  status: z.string().optional(),
});

const toySchema = z.object({
  name: z.string().min(1),
  category: z.string().optional(),
  purchaseDate: z.string().optional(),
  price: z.number().nonnegative(),
  condition: z.string().optional(),
});

const eventSchema = z.object({
  title: z.string().min(1),
  date: z.string().optional(),
  category: z.string().optional(),
  notes: z.string().optional(),
  priority: z.string().optional(),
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
  ok(res, await getEducationOverview());
});

bindCrud("/expenses", expenseSchema, listEducationExpenses, createEducationExpense, updateEducationExpense, deleteEducationExpense);
bindCrud("/courses", courseSchema, listCourses, createCourse, updateCourse, deleteCourse);
bindCrud("/books", bookSchema, listBooks, createBook, updateBook, deleteBook);
bindCrud("/toys", toySchema, listToys, createToy, updateToy, deleteToy);
bindCrud("/events", eventSchema, listEducationEvents, createEducationEvent, updateEducationEvent, deleteEducationEvent);

export default router;
