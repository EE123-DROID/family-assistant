import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "../config/env.js";

const DEFAULT_DATA = {
  tasks: [],
  transactions: [],
  accounts: [],
  investments: [],
  insurances: [],
  loans: [],
  healthMetrics: [],
  medicalRecords: [],
  checkups: [],
  fitnessPlans: [],
  educationExpenses: [],
  courses: [],
  books: [],
  toys: [],
  educationEvents: [],
  trips: [],
  furnitureItems: [],
  applianceItems: [],
  maintenanceRecords: [],
  invoices: [],
  knowledgeArticles: [],
  reminders: [],
  syncLogs: [],
};
const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export class JsonStore {
  constructor(filePath = env.dataFile) {
    this.filePath = path.isAbsolute(filePath)
      ? filePath
      : path.resolve(BACKEND_ROOT, filePath);
    this.writeChain = Promise.resolve();
  }

  async ensureFile() {
    if (existsSync(this.filePath)) {
      return;
    }

    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(DEFAULT_DATA, null, 2), "utf-8");
  }

  async read() {
    await this.ensureFile();
    const raw = await readFile(this.filePath, "utf-8");

    try {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_DATA,
        ...parsed,
      };
    } catch {
      return { ...DEFAULT_DATA };
    }
  }

  async write(data) {
    await this.ensureFile();

    this.writeChain = this.writeChain.then(async () => {
      await writeFile(this.filePath, JSON.stringify(data, null, 2), "utf-8");
    });

    await this.writeChain;
    return data;
  }

  async update(mutator) {
    const current = await this.read();
    const draft = structuredClone(current);
    const result = mutator(draft);
    const next = result ?? draft;
    await this.write(next);
    return next;
  }
}

export const store = new JsonStore();
