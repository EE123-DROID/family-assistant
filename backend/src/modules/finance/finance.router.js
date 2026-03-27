import { Router } from "express";
import { z } from "zod";
import {
  createAccount,
  createInsurance,
  createInvestment,
  createLoan,
  createTransaction,
  deleteAccount,
  deleteInsurance,
  deleteInvestment,
  deleteLoan,
  deleteTransaction,
  getAccountBalances,
  getFinanceOverview,
  listAccounts,
  listInsurances,
  listInvestments,
  listLoans,
  listTransactions,
  syncFinanceData,
  updateAccount,
  updateInsurance,
  updateInvestment,
  updateLoan,
} from "./finance.service.js";
import { TRANSACTION_TYPES } from "../../shared/constants.js";
import { fail, ok } from "../../shared/http.js";

const router = Router();

const transactionSchema = z.object({
  type: z.enum(TRANSACTION_TYPES),
  category: z.string().min(1),
  amount: z.number().positive(),
  account: z.string().optional(),
  accountId: z.string().optional(),
  description: z.string().optional(),
  date: z.string().optional(),
  source: z.string().optional(),
});

const accountSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["debit", "credit", "wallet", "cash", "investment"]).optional(),
  balance: z.number(),
  currency: z.string().optional(),
  institution: z.string().optional(),
});

const investmentSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["fund", "stock", "bond", "cash", "other"]).optional(),
  amount: z.number().nonnegative(),
  currentValue: z.number().nonnegative().optional(),
  riskLevel: z.enum(["low", "medium", "high"]).optional(),
});

const insuranceSchema = z.object({
  name: z.string().min(1),
  company: z.string().optional(),
  premium: z.number().nonnegative(),
  expiry: z.string().optional(),
  insured: z.string().optional(),
  status: z.enum(["active", "expired", "paused"]).optional(),
  notes: z.string().optional(),
});

const loanSchema = z.object({
  name: z.string().min(1),
  direction: z.enum(["lend", "borrow"]).optional(),
  amount: z.number().nonnegative(),
  outstanding: z.number().nonnegative().optional(),
  date: z.string().optional(),
  status: z.enum(["ongoing", "closed"]).optional(),
  notes: z.string().optional(),
});

function bindCrud(path, schema, list, create, update, remove) {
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
  ok(res, await getFinanceOverview());
});

router.get("/transactions", async (req, res) => {
  const transactions = await listTransactions({
    type: req.query.type,
    category: req.query.category,
    month: req.query.month,
  });
  ok(res, transactions);
});

router.post("/transactions", async (req, res) => {
  const parsed = transactionSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, "Invalid transaction payload", 400, parsed.error.flatten());
  }

  const transaction = await createTransaction(parsed.data);
  return ok(res, transaction, 201);
});

router.delete("/transactions/:id", async (req, res) => {
  const deleted = await deleteTransaction(req.params.id);
  if (!deleted) return fail(res, "Record not found", 404);
  return ok(res, { id: req.params.id });
});

router.get("/accounts/balances", async (_req, res) => {
  const accounts = await getAccountBalances();
  return ok(res, accounts);
});

bindCrud("/accounts", accountSchema, listAccounts, createAccount, updateAccount, deleteAccount);
bindCrud("/investments", investmentSchema, listInvestments, createInvestment, updateInvestment, deleteInvestment);
bindCrud("/insurances", insuranceSchema, listInsurances, createInsurance, updateInsurance, deleteInsurance);
bindCrud("/loans", loanSchema, listLoans, createLoan, updateLoan, deleteLoan);

router.post("/sync", async (_req, res) => {
  const result = await syncFinanceData();
  return ok(res, result, 201);
});

export default router;
