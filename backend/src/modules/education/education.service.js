import { v7 as uuidv7 } from "uuid";
import { store } from "../../core/store.js";
import { monthKey, recentMonthKeys } from "../../shared/date.js";

function nowIso() {
  return new Date().toISOString();
}

function normalizeExpense(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    date: input.date ?? now.slice(0, 10),
    category: input.category ?? "other",
    amount: Number(input.amount ?? 0),
    description: input.description ?? "",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeCourse(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    name: input.name ?? "Course",
    type: input.type ?? "general",
    cost: Number(input.cost ?? 0),
    frequency: input.frequency ?? "",
    progress: Number(input.progress ?? 0),
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeBook(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    title: input.title ?? "Book",
    category: input.category ?? "other",
    purchaseDate: input.purchaseDate ?? now.slice(0, 10),
    price: Number(input.price ?? 0),
    status: input.status ?? "todo",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeToy(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    name: input.name ?? "Toy",
    category: input.category ?? "other",
    purchaseDate: input.purchaseDate ?? now.slice(0, 10),
    price: Number(input.price ?? 0),
    condition: input.condition ?? "good",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeEvent(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    title: input.title ?? "Event",
    date: input.date ?? now.slice(0, 10),
    category: input.category ?? "general",
    notes: input.notes ?? "",
    priority: input.priority ?? "medium",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

async function listCollection(collection, sortBy = "createdAt") {
  const data = await store.read();
  return [...(data[collection] ?? [])].sort((a, b) => new Date(b[sortBy] ?? b.createdAt) - new Date(a[sortBy] ?? a.createdAt));
}

async function createItem(collection, payload, normalize) {
  const entity = normalize(payload);
  await store.update((data) => {
    data[collection] = [entity, ...(data[collection] ?? [])];
    return data;
  });
  return entity;
}

async function updateItem(collection, id, payload, normalize) {
  let updated = null;
  await store.update((data) => {
    data[collection] = (data[collection] ?? []).map((item) => {
      if (item.id !== id) return item;
      updated = normalize({ ...item, ...payload, id: item.id, createdAt: item.createdAt });
      return updated;
    });
    return data;
  });
  return updated;
}

async function deleteItem(collection, id) {
  let removed = false;
  await store.update((data) => {
    const before = (data[collection] ?? []).length;
    data[collection] = (data[collection] ?? []).filter((item) => item.id !== id);
    removed = data[collection].length < before;
    return data;
  });
  return removed;
}

export async function getEducationOverview() {
  const data = await store.read();
  const month = monthKey(new Date());
  const monthExpenses = (data.educationExpenses ?? []).filter((item) => item.date.startsWith(month));

  const expenseTrendTemplate = recentMonthKeys(6).map((m) => ({
    month: m,
    tuition: 0,
    books: 0,
    activities: 0,
    other: 0,
  }));

  const expenseMap = new Map(expenseTrendTemplate.map((item) => [item.month, item]));
  for (const item of data.educationExpenses ?? []) {
    const key = monthKey(item.date);
    const row = expenseMap.get(key);
    if (!row) continue;

    if (item.category === "tuition") row.tuition += item.amount;
    else if (item.category === "books") row.books += item.amount;
    else if (item.category === "activities") row.activities += item.amount;
    else row.other += item.amount;
  }

  const byCategoryMap = new Map();
  for (const item of monthExpenses) {
    const current = byCategoryMap.get(item.category) ?? 0;
    byCategoryMap.set(item.category, current + item.amount);
  }

  return {
    summary: {
      monthExpense: monthExpenses.reduce((sum, item) => sum + item.amount, 0),
      courseCount: (data.courses ?? []).length,
      bookCount: (data.books ?? []).length,
      toyCount: (data.toys ?? []).length,
      eventCount: (data.educationEvents ?? []).length,
    },
    expenseTrend: [...expenseMap.values()],
    expenseByCategory: [...byCategoryMap.entries()].map(([name, value]) => ({ name, value })),
  };
}

export const listEducationExpenses = () => listCollection("educationExpenses", "date");
export const createEducationExpense = (payload) => createItem("educationExpenses", payload, normalizeExpense);
export const updateEducationExpense = (id, payload) => updateItem("educationExpenses", id, payload, normalizeExpense);
export const deleteEducationExpense = (id) => deleteItem("educationExpenses", id);

export const listCourses = () => listCollection("courses");
export const createCourse = (payload) => createItem("courses", payload, normalizeCourse);
export const updateCourse = (id, payload) => updateItem("courses", id, payload, normalizeCourse);
export const deleteCourse = (id) => deleteItem("courses", id);

export const listBooks = () => listCollection("books", "purchaseDate");
export const createBook = (payload) => createItem("books", payload, normalizeBook);
export const updateBook = (id, payload) => updateItem("books", id, payload, normalizeBook);
export const deleteBook = (id) => deleteItem("books", id);

export const listToys = () => listCollection("toys", "purchaseDate");
export const createToy = (payload) => createItem("toys", payload, normalizeToy);
export const updateToy = (id, payload) => updateItem("toys", id, payload, normalizeToy);
export const deleteToy = (id) => deleteItem("toys", id);

export const listEducationEvents = () => listCollection("educationEvents", "date");
export const createEducationEvent = (payload) => createItem("educationEvents", payload, normalizeEvent);
export const updateEducationEvent = (id, payload) => updateItem("educationEvents", id, payload, normalizeEvent);
export const deleteEducationEvent = (id) => deleteItem("educationEvents", id);
