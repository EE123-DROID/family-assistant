import { v7 as uuidv7 } from "uuid";
import { store } from "../../core/store.js";
import { TRANSACTION_TYPES } from "../../shared/constants.js";
import { monthKey, recentMonthKeys, toIsoDate } from "../../shared/date.js";

const ACCOUNT_TYPES = ["debit", "credit", "wallet", "cash", "investment"];
const INVESTMENT_TYPES = ["fund", "stock", "bond", "cash", "other"];
const RISK_LEVELS = ["low", "medium", "high"];
const INSURANCE_STATUS = ["active", "expired", "paused"];
const LOAN_DIRECTIONS = ["lend", "borrow"];
const LOAN_STATUS = ["ongoing", "closed"];

function nowIso() {
  return new Date().toISOString();
}

function normalizeTransaction(input) {
  return {
    id: input.id ?? uuidv7(),
    type: TRANSACTION_TYPES.includes(input.type) ? input.type : "expense",
    category: input.category ?? "other",
    amount: Number(input.amount ?? 0),
    account: input.account ?? "cash",
    accountId: input.accountId ?? null,
    description: input.description ?? "",
    date: input.date ?? toIsoDate(),
    source: input.source ?? "manual",
    createdAt: input.createdAt ?? nowIso(),
  };
}

function normalizeAccount(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    name: input.name ?? "Account",
    type: ACCOUNT_TYPES.includes(input.type) ? input.type : "debit",
    balance: Number(input.balance ?? 0),
    currency: input.currency ?? "CNY",
    institution: input.institution ?? "",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeInvestment(input) {
  const now = nowIso();
  const amount = Number(input.amount ?? 0);
  const currentValue = Number(input.currentValue ?? amount);
  const profitRate = amount > 0 ? Number((((currentValue - amount) / amount) * 100).toFixed(2)) : Number(input.profitRate ?? 0);

  return {
    id: input.id ?? uuidv7(),
    name: input.name ?? "Investment",
    type: INVESTMENT_TYPES.includes(input.type) ? input.type : "other",
    amount,
    currentValue,
    profitRate,
    riskLevel: RISK_LEVELS.includes(input.riskLevel) ? input.riskLevel : "medium",
    updatedAt: now,
    createdAt: input.createdAt ?? now,
  };
}

function normalizeInsurance(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    name: input.name ?? "Insurance",
    company: input.company ?? "",
    premium: Number(input.premium ?? 0),
    expiry: input.expiry ?? toIsoDate(),
    insured: input.insured ?? "Family",
    status: INSURANCE_STATUS.includes(input.status) ? input.status : "active",
    notes: input.notes ?? "",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeLoan(input) {
  const now = nowIso();
  const amount = Number(input.amount ?? 0);
  return {
    id: input.id ?? uuidv7(),
    name: input.name ?? "Loan",
    direction: LOAN_DIRECTIONS.includes(input.direction) ? input.direction : "lend",
    amount,
    outstanding: Number(input.outstanding ?? Math.abs(amount)),
    date: input.date ?? toIsoDate(),
    status: LOAN_STATUS.includes(input.status) ? input.status : "ongoing",
    notes: input.notes ?? "",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function sortByCreatedDesc(list) {
  return [...list].sort((a, b) => new Date(b.createdAt ?? b.updatedAt) - new Date(a.createdAt ?? a.updatedAt));
}

function findAccountIndex(accounts, accountId, accountName) {
  if (accountId) {
    const byId = accounts.findIndex((item) => item.id === accountId);
    if (byId !== -1) return byId;
  }

  if (accountName) {
    return accounts.findIndex((item) => item.name === accountName);
  }

  return -1;
}

function applyTransactionToAccounts(accounts, transaction, multiplier = 1) {
  const index = findAccountIndex(accounts, transaction.accountId, transaction.account);
  if (index === -1) {
    return;
  }

  const sign = transaction.type === "income" ? 1 : -1;
  const delta = sign * Number(transaction.amount) * multiplier;
  const next = Number(accounts[index].balance ?? 0) + delta;
  accounts[index] = {
    ...accounts[index],
    balance: Number(next.toFixed(2)),
    updatedAt: nowIso(),
  };
}

async function createEntity(collection, payload, normalize) {
  const entity = normalize(payload);

  await store.update((data) => {
    data[collection] = [entity, ...(data[collection] ?? [])];
    return data;
  });

  return entity;
}

async function updateEntity(collection, id, payload, normalize) {
  let updated = null;

  await store.update((data) => {
    data[collection] = (data[collection] ?? []).map((item) => {
      if (item.id !== id) {
        return item;
      }

      updated = normalize({
        ...item,
        ...payload,
        id: item.id,
        createdAt: item.createdAt,
      });

      return updated;
    });

    return data;
  });

  return updated;
}

async function deleteEntity(collection, id) {
  let removed = false;

  await store.update((data) => {
    const before = (data[collection] ?? []).length;
    data[collection] = (data[collection] ?? []).filter((item) => item.id !== id);
    removed = data[collection].length < before;
    return data;
  });

  return removed;
}

export async function listTransactions(filters = {}) {
  const { type, category, month } = filters;
  const data = await store.read();

  return (data.transactions ?? [])
    .filter((item) => (!type || item.type === type))
    .filter((item) => (!category || item.category === category))
    .filter((item) => (!month || item.date.startsWith(month)))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

export async function createTransaction(payload) {
  const transaction = normalizeTransaction(payload);

  await store.update((data) => {
    data.transactions = [transaction, ...(data.transactions ?? [])];
    applyTransactionToAccounts(data.accounts ?? [], transaction, 1);
    return data;
  });

  return transaction;
}

export async function deleteTransaction(id) {
  let removed = false;

  await store.update((data) => {
    const current = data.transactions ?? [];
    const target = current.find((item) => item.id === id);

    if (!target) {
      return data;
    }

    data.transactions = current.filter((item) => item.id !== id);
    applyTransactionToAccounts(data.accounts ?? [], target, -1);
    removed = true;
    return data;
  });

  return removed;
}

export async function listAccounts() {
  const data = await store.read();
  return sortByCreatedDesc(data.accounts ?? []);
}

export async function getAccountBalances() {
  const data = await store.read();
  const accounts = data.accounts ?? [];

  if (accounts.length > 0) {
    return accounts.map((item) => ({
      id: item.id,
      account: item.name,
      type: item.type,
      balance: Number(item.balance ?? 0),
      currency: item.currency ?? "CNY",
    }));
  }

  const map = new Map();
  for (const transaction of data.transactions ?? []) {
    const key = transaction.account ?? "cash";
    const current = map.get(key) ?? 0;
    const sign = transaction.type === "income" ? 1 : -1;
    map.set(key, current + sign * Number(transaction.amount ?? 0));
  }

  return [...map.entries()].map(([account, balance]) => ({
    id: null,
    account,
    type: "wallet",
    balance: Number(balance.toFixed(2)),
    currency: "CNY",
  }));
}

export async function createAccount(payload) {
  return createEntity("accounts", payload, normalizeAccount);
}

export async function updateAccount(id, payload) {
  return updateEntity("accounts", id, payload, normalizeAccount);
}

export async function deleteAccount(id) {
  return deleteEntity("accounts", id);
}

export async function listInvestments() {
  const data = await store.read();
  return sortByCreatedDesc(data.investments ?? []);
}

export async function createInvestment(payload) {
  return createEntity("investments", payload, normalizeInvestment);
}

export async function updateInvestment(id, payload) {
  return updateEntity("investments", id, payload, normalizeInvestment);
}

export async function deleteInvestment(id) {
  return deleteEntity("investments", id);
}

export async function listInsurances() {
  const data = await store.read();
  return sortByCreatedDesc(data.insurances ?? []);
}

export async function createInsurance(payload) {
  return createEntity("insurances", payload, normalizeInsurance);
}

export async function updateInsurance(id, payload) {
  return updateEntity("insurances", id, payload, normalizeInsurance);
}

export async function deleteInsurance(id) {
  return deleteEntity("insurances", id);
}

export async function listLoans() {
  const data = await store.read();
  return sortByCreatedDesc(data.loans ?? []);
}

export async function createLoan(payload) {
  return createEntity("loans", payload, normalizeLoan);
}

export async function updateLoan(id, payload) {
  return updateEntity("loans", id, payload, normalizeLoan);
}

export async function deleteLoan(id) {
  return deleteEntity("loans", id);
}

export async function syncFinanceData() {
  const now = nowIso();
  const today = toIsoDate();

  const syncedItems = [
    normalizeTransaction({
      type: "expense",
      category: "shopping",
      amount: 128,
      account: "ICBC Debit",
      description: "Mock bank sync purchase",
      date: today,
      source: "sync",
    }),
    normalizeTransaction({
      type: "income",
      category: "investment",
      amount: 320,
      account: "ICBC Debit",
      description: "Mock fund income",
      date: today,
      source: "sync",
    }),
  ];

  const syncLog = {
    id: uuidv7(),
    provider: "mock-bank",
    status: "success",
    createdAt: now,
    count: syncedItems.length,
  };

  await store.update((data) => {
    data.transactions = [...syncedItems, ...(data.transactions ?? [])];
    data.syncLogs = [syncLog, ...(data.syncLogs ?? [])];

    for (const tx of syncedItems) {
      applyTransactionToAccounts(data.accounts ?? [], tx, 1);
    }

    return data;
  });

  return {
    transactions: syncedItems,
    log: syncLog,
  };
}

export async function getFinanceOverview() {
  const data = await store.read();
  const month = monthKey(new Date());
  const monthTransactions = (data.transactions ?? []).filter((item) => item.date.startsWith(month));

  const monthIncome = monthTransactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const monthExpense = monthTransactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const accountAssets = (data.accounts ?? []).reduce((sum, item) => sum + Number(item.balance), 0);
  const investmentAssets = (data.investments ?? []).reduce((sum, item) => sum + Number(item.currentValue), 0);

  const incomeTemplate = recentMonthKeys(6).map((m) => ({
    month: m,
    salary: 0,
    bonus: 0,
    investment: 0,
    other: 0,
  }));
  const expenseTemplate = recentMonthKeys(6).map((m) => ({
    month: m,
    food: 0,
    transport: 0,
    shopping: 0,
    other: 0,
  }));

  const incomeMap = new Map(incomeTemplate.map((item) => [item.month, item]));
  const expenseMap = new Map(expenseTemplate.map((item) => [item.month, item]));

  for (const tx of data.transactions ?? []) {
    const key = monthKey(tx.date);

    if (tx.type === "income") {
      const row = incomeMap.get(key);
      if (!row) continue;

      if (tx.category === "salary") row.salary += tx.amount;
      else if (tx.category === "bonus") row.bonus += tx.amount;
      else if (tx.category === "investment") row.investment += tx.amount;
      else row.other += tx.amount;
    } else {
      const row = expenseMap.get(key);
      if (!row) continue;

      if (tx.category === "food") row.food += tx.amount;
      else if (tx.category === "transport") row.transport += tx.amount;
      else if (tx.category === "shopping") row.shopping += tx.amount;
      else row.other += tx.amount;
    }
  }

  const expenseCategoryMap = new Map();
  for (const tx of monthTransactions.filter((item) => item.type === "expense")) {
    const current = expenseCategoryMap.get(tx.category) ?? 0;
    expenseCategoryMap.set(tx.category, current + tx.amount);
  }

  const expenseByCategory = [...expenseCategoryMap.entries()].map(([name, value]) => ({ name, value }));

  return {
    summary: {
      monthIncome,
      monthExpense,
      monthBalance: monthIncome - monthExpense,
      totalAssets: accountAssets + investmentAssets,
      accountCount: (data.accounts ?? []).length,
      investmentCount: (data.investments ?? []).length,
      insuranceCount: (data.insurances ?? []).length,
      loanCount: (data.loans ?? []).length,
    },
    incomeTrend: [...incomeMap.values()],
    expenseTrend: [...expenseMap.values()],
    expenseByCategory,
  };
}
