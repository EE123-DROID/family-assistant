import { v7 as uuidv7 } from "uuid";
import { store } from "../../core/store.js";

function nowIso() {
  return new Date().toISOString();
}

function normalizeMetric(input) {
  return {
    id: input.id ?? uuidv7(),
    member: input.member ?? "Family Member",
    date: input.date ?? nowIso().slice(0, 10),
    weight: Number(input.weight ?? 0),
    heartRate: Number(input.heartRate ?? 0),
    bloodPressure: input.bloodPressure ?? "",
    createdAt: input.createdAt ?? nowIso(),
  };
}

function normalizeMedicalRecord(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    member: input.member ?? "Family Member",
    date: input.date ?? now.slice(0, 10),
    hospital: input.hospital ?? "",
    department: input.department ?? "",
    diagnosis: input.diagnosis ?? "",
    doctor: input.doctor ?? "",
    notes: input.notes ?? "",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeCheckup(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    member: input.member ?? "Family Member",
    date: input.date ?? now.slice(0, 10),
    type: input.type ?? "General",
    hospital: input.hospital ?? "",
    result: input.result ?? "",
    notes: input.notes ?? "",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

function normalizeFitnessPlan(input) {
  const now = nowIso();
  return {
    id: input.id ?? uuidv7(),
    member: input.member ?? "Family Member",
    plan: input.plan ?? "",
    frequency: input.frequency ?? "",
    progress: Number(input.progress ?? 0),
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

async function listCollection(collection) {
  const data = await store.read();
  return [...(data[collection] ?? [])].sort((a, b) => new Date(b.createdAt ?? b.updatedAt) - new Date(a.createdAt ?? a.updatedAt));
}

async function createCollectionItem(collection, payload, normalize) {
  const entity = normalize(payload);
  await store.update((data) => {
    data[collection] = [entity, ...(data[collection] ?? [])];
    return data;
  });
  return entity;
}

async function updateCollectionItem(collection, id, payload, normalize) {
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

async function deleteCollectionItem(collection, id) {
  let removed = false;
  await store.update((data) => {
    const before = (data[collection] ?? []).length;
    data[collection] = (data[collection] ?? []).filter((item) => item.id !== id);
    removed = data[collection].length < before;
    return data;
  });
  return removed;
}

export async function getHealthOverview() {
  const data = await store.read();
  const metrics = [...(data.healthMetrics ?? [])].sort((a, b) => new Date(a.date) - new Date(b.date));
  const latest = metrics[metrics.length - 1] ?? null;

  return {
    summary: {
      latestWeight: latest?.weight ?? 0,
      latestHeartRate: latest?.heartRate ?? 0,
      metricCount: metrics.length,
      medicalCount: (data.medicalRecords ?? []).length,
      checkupCount: (data.checkups ?? []).length,
      fitnessPlanCount: (data.fitnessPlans ?? []).length,
    },
    metrics,
    weeklySteps: [
      { day: "Mon", steps: 8500 },
      { day: "Tue", steps: 10200 },
      { day: "Wed", steps: 7800 },
      { day: "Thu", steps: 11500 },
      { day: "Fri", steps: 9200 },
      { day: "Sat", steps: 15000 },
      { day: "Sun", steps: 12000 }
    ],
  };
}

export async function listHealthMetrics() {
  return listCollection("healthMetrics");
}

export async function createHealthMetric(payload) {
  return createCollectionItem("healthMetrics", payload, normalizeMetric);
}

export async function updateHealthMetric(id, payload) {
  return updateCollectionItem("healthMetrics", id, payload, normalizeMetric);
}

export async function deleteHealthMetric(id) {
  return deleteCollectionItem("healthMetrics", id);
}

export async function listMedicalRecords() {
  return listCollection("medicalRecords");
}

export async function createMedicalRecord(payload) {
  return createCollectionItem("medicalRecords", payload, normalizeMedicalRecord);
}

export async function updateMedicalRecord(id, payload) {
  return updateCollectionItem("medicalRecords", id, payload, normalizeMedicalRecord);
}

export async function deleteMedicalRecord(id) {
  return deleteCollectionItem("medicalRecords", id);
}

export async function listCheckups() {
  return listCollection("checkups");
}

export async function createCheckup(payload) {
  return createCollectionItem("checkups", payload, normalizeCheckup);
}

export async function updateCheckup(id, payload) {
  return updateCollectionItem("checkups", id, payload, normalizeCheckup);
}

export async function deleteCheckup(id) {
  return deleteCollectionItem("checkups", id);
}

export async function listFitnessPlans() {
  return listCollection("fitnessPlans");
}

export async function createFitnessPlan(payload) {
  return createCollectionItem("fitnessPlans", payload, normalizeFitnessPlan);
}

export async function updateFitnessPlan(id, payload) {
  return updateCollectionItem("fitnessPlans", id, payload, normalizeFitnessPlan);
}

export async function deleteFitnessPlan(id) {
  return deleteCollectionItem("fitnessPlans", id);
}
