import { v7 as uuidv7 } from "uuid";
import { store } from "../../core/store.js";
import { DOMAIN_CATEGORIES, TASK_PRIORITY, TASK_STATUS } from "../../shared/constants.js";
import { toIsoDate } from "../../shared/date.js";

function normalizeTask(input) {
  const now = new Date().toISOString();
  return {
    id: input.id ?? uuidv7(),
    title: input.title,
    category: DOMAIN_CATEGORIES.includes(input.category) ? input.category : "other",
    status: TASK_STATUS.includes(input.status) ? input.status : "todo",
    priority: TASK_PRIORITY.includes(input.priority) ? input.priority : "medium",
    dueDate: input.dueDate ?? toIsoDate(),
    notes: input.notes ?? "",
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}

export async function listTasks(filters = {}) {
  const data = await store.read();
  const { category, status } = filters;

  return data.tasks
    .filter((task) => (!category || task.category === category))
    .filter((task) => (!status || task.status === status))
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
}

export async function createTask(payload) {
  const newTask = normalizeTask(payload);

  await store.update((data) => {
    data.tasks.unshift(newTask);
    return data;
  });

  return newTask;
}

export async function updateTask(taskId, payload) {
  let updated = null;

  await store.update((data) => {
    data.tasks = data.tasks.map((task) => {
      if (task.id !== taskId) {
        return task;
      }

      updated = normalizeTask({
        ...task,
        ...payload,
        id: task.id,
        createdAt: task.createdAt,
      });

      return updated;
    });

    return data;
  });

  return updated;
}

export async function removeTask(taskId) {
  let removed = false;

  await store.update((data) => {
    const before = data.tasks.length;
    data.tasks = data.tasks.filter((task) => task.id !== taskId);
    removed = data.tasks.length < before;
    return data;
  });

  return removed;
}
