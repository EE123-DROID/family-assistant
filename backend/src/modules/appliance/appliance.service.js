import { v7 as uuidv7 } from "uuid";
import { store } from "../../core/store.js";
import { monthKey, recentMonthKeys } from "../../shared/date.js";

function nowIso() {
  return new Date().toISOString();
}

function normalizeFurniture(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    name: input.name ?? "Furniture",
    category: input.category ?? "general",
    brand: input.brand ?? "",
    purchaseDate: input.purchaseDate ?? now.slice(0, 10),
    price: Number(input.price ?? 0),
    warranty: input.warranty ?? "",
    status: input.status ?? "normal",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeAppliance(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    name: input.name ?? "Appliance",
    category: input.category ?? "general",
    model: input.model ?? "",
    purchaseDate: input.purchaseDate ?? now.slice(0, 10),
    price: Number(input.price ?? 0),
    warranty: input.warranty ?? "",
    nextMaintenance: input.nextMaintenance ?? "",
    status: input.status ?? "normal",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeMaintenance(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    item: input.item ?? "",
    type: input.type ?? "maintenance",
    date: input.date ?? now.slice(0, 10),
    cost: Number(input.cost ?? 0),
    provider: input.provider ?? "",
    notes: input.notes ?? "",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeInvoice(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    item: input.item ?? "",
    seller: input.seller ?? "",
    date: input.date ?? now.slice(0, 10),
    amount: Number(input.amount ?? 0),
    invoiceNo: input.invoiceNo ?? `INV-${Date.now()}`,
    type: input.type ?? "electronic",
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

function parseWarrantyYears(value) {
  const match = String(value ?? "").match(/(\d+)/);
  if (!match) return null;
  return Number(match[1]);
}

export async function getApplianceOverview() {
  const data = await store.read();
  const purchases = [...(data.furnitureItems ?? []), ...(data.applianceItems ?? [])]
    .map((item) => ({
      month: monthKey(item.purchaseDate),
      furniture: data.furnitureItems?.some((f) => f.id === item.id) ? Number(item.price) : 0,
      appliance: data.applianceItems?.some((a) => a.id === item.id) ? Number(item.price) : 0,
      accessories: 0,
    }));

  const monthlyTemplate = recentMonthKeys(6).map((m) => ({ month: m, furniture: 0, appliance: 0, accessories: 0 }));
  const monthlyMap = new Map(monthlyTemplate.map((item) => [item.month, item]));
  for (const item of purchases) {
    const row = monthlyMap.get(item.month);
    if (!row) continue;
    row.furniture += item.furniture;
    row.appliance += item.appliance;
    row.accessories += item.accessories;
  }

  const now = new Date();
  const alerts = [];
  for (const item of data.applianceItems ?? []) {
    if (item.nextMaintenance) {
      const due = new Date(item.nextMaintenance);
      const daysLeft = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
      if (daysLeft <= 90) {
        alerts.push({
          id: `${item.id}-maintenance`,
          item: item.name,
          type: "maintenance due",
          date: item.nextMaintenance,
          daysLeft,
          priority: daysLeft <= 30 ? "high" : "medium",
        });
      }
    }

    const years = parseWarrantyYears(item.warranty);
    if (years) {
      const expiry = new Date(item.purchaseDate);
      expiry.setFullYear(expiry.getFullYear() + years);
      const daysLeft = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
      if (daysLeft <= 120) {
        alerts.push({
          id: `${item.id}-warranty`,
          item: item.name,
          type: "warranty expiry",
          date: expiry.toISOString().slice(0, 10),
          daysLeft,
          priority: daysLeft <= 30 ? "high" : "low",
        });
      }
    }
  }

  return {
    summary: {
      furnitureCount: (data.furnitureItems ?? []).length,
      applianceCount: (data.applianceItems ?? []).length,
      maintenanceCount: (data.maintenanceRecords ?? []).length,
      invoiceCount: (data.invoices ?? []).length,
    },
    purchaseTrend: [...monthlyMap.values()],
    alerts: alerts.sort((a, b) => a.daysLeft - b.daysLeft),
  };
}

export const listFurnitureItems = () => listCollection("furnitureItems", "purchaseDate");
export const createFurnitureItem = (payload) => createItem("furnitureItems", payload, normalizeFurniture);
export const updateFurnitureItem = (id, payload) => updateItem("furnitureItems", id, payload, normalizeFurniture);
export const deleteFurnitureItem = (id) => deleteItem("furnitureItems", id);

export const listApplianceItems = () => listCollection("applianceItems", "purchaseDate");
export const createApplianceItem = (payload) => createItem("applianceItems", payload, normalizeAppliance);
export const updateApplianceItem = (id, payload) => updateItem("applianceItems", id, payload, normalizeAppliance);
export const deleteApplianceItem = (id) => deleteItem("applianceItems", id);

export const listMaintenanceRecords = () => listCollection("maintenanceRecords", "date");
export const createMaintenanceRecord = (payload) => createItem("maintenanceRecords", payload, normalizeMaintenance);
export const updateMaintenanceRecord = (id, payload) => updateItem("maintenanceRecords", id, payload, normalizeMaintenance);
export const deleteMaintenanceRecord = (id) => deleteItem("maintenanceRecords", id);

export const listInvoices = () => listCollection("invoices", "date");
export const createInvoice = (payload) => createItem("invoices", payload, normalizeInvoice);
export const updateInvoice = (id, payload) => updateItem("invoices", id, payload, normalizeInvoice);
export const deleteInvoice = (id) => deleteItem("invoices", id);
