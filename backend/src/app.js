import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import tasksRouter from "./modules/tasks/tasks.router.js";
import financeRouter from "./modules/finance/finance.router.js";
import remindersRouter from "./modules/reminders/reminders.router.js";
import statsRouter from "./modules/stats/stats.router.js";
import voiceRouter from "./modules/voice/voice.router.js";
import healthRouter from "./modules/health/health.router.js";
import educationRouter from "./modules/education/education.router.js";
import travelRouter from "./modules/travel/travel.router.js";
import applianceRouter from "./modules/appliance/appliance.router.js";
import knowledgeRouter from "./modules/knowledge/knowledge.router.js";

const app = express();

function isCorsOriginAllowed(origin) {
  if (!origin) {
    return true;
  }

  if (env.frontendOrigins.includes("*")) {
    return true;
  }

  return env.frontendOrigins.includes(origin);
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (isCorsOriginAllowed(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: false,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    data: {
      service: "family-fig-backend",
      status: "ok",
      now: new Date().toISOString(),
    },
  });
});

app.use("/api/tasks", tasksRouter);
app.use("/api/finance", financeRouter);
app.use("/api/health", healthRouter);
app.use("/api/education", educationRouter);
app.use("/api/travel", travelRouter);
app.use("/api/appliance", applianceRouter);
app.use("/api/knowledge", knowledgeRouter);
app.use("/api/reminders", remindersRouter);
app.use("/api/stats", statsRouter);
app.use("/api/voice", voiceRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

export default app;
