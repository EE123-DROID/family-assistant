import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 3001),
  host: process.env.HOST ?? "0.0.0.0",
  frontendOrigins: (process.env.FRONTEND_ORIGINS ?? "*")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
  dataFile: process.env.DATA_FILE ?? "./data/store.json",
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  openaiModel: process.env.OPENAI_MODEL ?? "gpt-5-mini",
};
