import { v7 as uuidv7 } from "uuid";
import { store } from "../../core/store.js";
import { monthKey, recentMonthKeys } from "../../shared/date.js";

function nowIso() {
  return new Date().toISOString();
}

function normalizeTrip(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    title: input.title ?? "Trip",
    type: input.type ?? "business",
    startDate: input.startDate ?? now.slice(0, 10),
    endDate: input.endDate ?? now.slice(0, 10),
    destination: input.destination ?? "",
    budget: Number(input.budget ?? 0),
    actualCost: Number(input.actualCost ?? 0),
    status: input.status ?? "upcoming",
    notes: input.notes ?? "",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

export async function listTrips(filters = {}) {
  const data = await store.read();
  const { status } = filters;

  return [...(data.trips ?? [])]
    .filter((item) => (!status || item.status === status))
    .sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
}

export async function createTrip(payload) {
  const trip = normalizeTrip(payload);
  await store.update((data) => {
    data.trips = [trip, ...(data.trips ?? [])];
    return data;
  });
  return trip;
}

export async function updateTrip(id, payload) {
  let updated = null;
  await store.update((data) => {
    data.trips = (data.trips ?? []).map((item) => {
      if (item.id !== id) return item;
      updated = normalizeTrip({ ...item, ...payload, id: item.id, createdAt: item.createdAt });
      return updated;
    });
    return data;
  });
  return updated;
}

export async function deleteTrip(id) {
  let removed = false;
  await store.update((data) => {
    const before = (data.trips ?? []).length;
    data.trips = (data.trips ?? []).filter((item) => item.id !== id);
    removed = data.trips.length < before;
    return data;
  });
  return removed;
}

export async function getTravelOverview() {
  const data = await store.read();
  const trips = data.trips ?? [];
  const month = monthKey(new Date());

  const monthTrips = trips.filter((item) => monthKey(item.startDate) === month);
  const monthlyTemplate = recentMonthKeys(6).map((m) => ({ month: m, trips: 0, budget: 0, actualCost: 0 }));
  const monthlyMap = new Map(monthlyTemplate.map((item) => [item.month, item]));

  for (const trip of trips) {
    const key = monthKey(trip.startDate);
    const row = monthlyMap.get(key);
    if (!row) continue;
    row.trips += 1;
    row.budget += Number(trip.budget ?? 0);
    row.actualCost += Number(trip.actualCost ?? 0);
  }

  const cityMap = new Map();
  for (const trip of trips) {
    const current = cityMap.get(trip.destination) ?? { name: trip.destination, trips: 0, cost: 0 };
    current.trips += 1;
    current.cost += Number(trip.actualCost || trip.budget || 0);
    cityMap.set(trip.destination, current);
  }

  return {
    summary: {
      monthTripCount: monthTrips.length,
      monthBudget: monthTrips.reduce((sum, item) => sum + Number(item.budget), 0),
      yearTravelDays: trips.reduce((sum, item) => {
        const start = new Date(item.startDate);
        const end = new Date(item.endDate);
        const diff = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
        return sum + diff;
      }, 0),
      cityCount: cityMap.size,
    },
    monthlyTrend: [...monthlyMap.values()],
    cities: [...cityMap.values()].sort((a, b) => b.trips - a.trips).slice(0, 6),
    upcoming: trips.filter((item) => item.status === "upcoming"),
    history: trips.filter((item) => item.status === "done"),
  };
}
