import { v7 as uuidv7 } from "uuid";
import { store } from "../../core/store.js";
import { toIsoDate } from "../../shared/date.js";

function nowIso() {
  return new Date().toISOString();
}

function defaultRemindAt(date) {
  return `${date}T09:00:00.000Z`;
}

function normalizeReminder(input) {
  const now = nowIso();
  const date = input.date ?? toIsoDate();

  return {
    id: input.id ?? uuidv7(),
    title: input.title ?? "Reminder",
    content: input.content ?? input.title ?? "",
    date,
    remindAt: input.remindAt ?? defaultRemindAt(date),
    type: input.type ?? "info",
    channel: input.channel ?? "voice",
    spokenAt: input.spokenAt ?? null,
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

export async function listReminders({ fromDate, toDate } = {}) {
  const data = await store.read();

  return (data.reminders ?? [])
    .filter((item) => (!fromDate || item.date >= fromDate))
    .filter((item) => (!toDate || item.date <= toDate))
    .sort((a, b) => new Date(a.remindAt ?? a.date) - new Date(b.remindAt ?? b.date));
}

export async function createReminder(payload) {
  const reminder = normalizeReminder(payload);

  await store.update((data) => {
    data.reminders = [reminder, ...(data.reminders ?? [])];
    return data;
  });

  return reminder;
}

export async function updateReminder(id, payload) {
  let updated = null;

  await store.update((data) => {
    data.reminders = (data.reminders ?? []).map((item) => {
      if (item.id !== id) return item;
      updated = normalizeReminder({ ...item, ...payload, id: item.id, createdAt: item.createdAt });
      return updated;
    });

    return data;
  });

  return updated;
}

export async function deleteReminder(id) {
  let removed = false;

  await store.update((data) => {
    const before = (data.reminders ?? []).length;
    data.reminders = (data.reminders ?? []).filter((item) => item.id !== id);
    removed = data.reminders.length < before;
    return data;
  });

  return removed;
}

export async function listDueReminders({ now = nowIso(), autoAcknowledge = false } = {}) {
  const nowDate = new Date(now);
  const due = [];

  await store.update((data) => {
    data.reminders = (data.reminders ?? []).map((item) => {
      const remindAt = item.remindAt ? new Date(item.remindAt) : new Date(defaultRemindAt(item.date));
      const isDue = remindAt <= nowDate && !item.spokenAt;

      if (isDue) {
        due.push(item);
        if (autoAcknowledge) {
          return {
            ...item,
            spokenAt: nowDate.toISOString(),
            updatedAt: nowDate.toISOString(),
          };
        }
      }

      return item;
    });

    return data;
  });

  return due.sort((a, b) => new Date(a.remindAt) - new Date(b.remindAt));
}
