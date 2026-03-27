import OpenAI from "openai";
import { env } from "../../config/env.js";
import { DOMAIN_CATEGORIES } from "../../shared/constants.js";
import { shiftDate, toIsoDate } from "../../shared/date.js";

const client = env.openaiApiKey ? new OpenAI({ apiKey: env.openaiApiKey }) : null;

const SYSTEM_PROMPT = [
  "You are an NLU parser for a family affairs assistant.",
  "Return ONLY valid JSON.",
  "Schema:",
  "{",
  '  "intent": "create_transaction|create_task|create_reminder|query_stats|unknown",',
  '  "category": "finance|health|education|travel|appliance|other",',
  '  "title": "string",',
  '  "amount": number,',
  '  "type": "income|expense",',
  '  "date": "YYYY-MM-DD",',
  '  "notes": "string"',
  "}",
  "When uncertain, use intent=unknown and keep available fields.",
].join("\n");

const REGEX = {
  financeCategory: /\u6536\u652f|\u5de5\u8d44|\u62a5\u9500|\u8d37\u6b3e|\u501f|\u8d26\u5355|income|expense|bill/i,
  healthCategory: /\u4f53\u68c0|\u5c31\u8bca|\u533b\u7597|\u836f|\u8fd0\u52a8|health|hospital/i,
  educationCategory: /\u6559\u80b2|\u57f9\u8bad|\u56fe\u4e66|\u4f5c\u4e1a|\u8bfe\u7a0b|education|school/i,
  travelCategory: /\u51fa\u5dee|\u5dee\u65c5|\u673a\u7968|\u9152\u5e97|travel|trip/i,
  applianceCategory: /\u5bb6\u7535|\u5bb6\u5177|\u7ef4\u4fee|\u53d1\u7968|\u4fdd\u4fee|appliance/i,

  remindIntent: /\u63d0\u9192|remind/i,
  incomeIntent: /\u6536\u5165|\u5de5\u8d44|\u5956\u91d1|\u5165\u8d26|\u6536\u6b3e|income/i,
  expenseIntent: /\u652f\u51fa|\u82b1|\u4e70|\u4ed8\u6b3e|\u6d88\u8d39|expense/i,
  taskIntent: /\u5f85\u529e|\u9700\u8981|\u5b89\u6392|todo|\u4efb\u52a1/i,
  queryIntent: /\u7edf\u8ba1|\u62a5\u8868|\u5206\u6790|dashboard/i,

  today: /\u4eca\u5929|today/i,
  tomorrow: /\u660e\u5929|tomorrow/i,
  dayAfterTomorrow: /\u540e\u5929/i,
  nextWeek: /\u4e0b\u5468/i,
};

function safeJsonParse(input) {
  if (!input) {
    return null;
  }

  try {
    return JSON.parse(input);
  } catch {
    const start = input.indexOf("{");
    const end = input.lastIndexOf("}");

    if (start === -1 || end === -1 || start >= end) {
      return null;
    }

    try {
      return JSON.parse(input.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

function inferCategory(text) {
  const value = String(text ?? "");

  if (REGEX.financeCategory.test(value)) return "finance";
  if (REGEX.healthCategory.test(value)) return "health";
  if (REGEX.educationCategory.test(value)) return "education";
  if (REGEX.travelCategory.test(value)) return "travel";
  if (REGEX.applianceCategory.test(value)) return "appliance";

  return "other";
}

function inferDate(text) {
  const value = String(text ?? "");

  if (REGEX.today.test(value)) return toIsoDate();
  if (REGEX.tomorrow.test(value)) return shiftDate(1);
  if (REGEX.dayAfterTomorrow.test(value)) return shiftDate(2);
  if (REGEX.nextWeek.test(value)) return shiftDate(7);

  const fullDate = value.match(/(20\d{2})[-/.\u5e74](\d{1,2})[-/.\u6708](\d{1,2})/);
  if (fullDate) {
    const [, y, m, d] = fullDate;
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  return toIsoDate();
}

function parseAmount(text) {
  const match = String(text ?? "").match(/(\d+(?:\.\d+)?)/);
  return Number(match?.[1] ?? 0);
}

function parseWithRules(text) {
  const amount = parseAmount(text);
  const category = inferCategory(text);
  const date = inferDate(text);

  if (REGEX.remindIntent.test(text)) {
    return {
      intent: "create_reminder",
      category,
      title: text,
      date,
      notes: text,
    };
  }

  if (REGEX.incomeIntent.test(text)) {
    return {
      intent: "create_transaction",
      category: "finance",
      title: text,
      amount,
      type: "income",
      date,
      notes: text,
    };
  }

  if (REGEX.expenseIntent.test(text)) {
    return {
      intent: "create_transaction",
      category: "finance",
      title: text,
      amount,
      type: "expense",
      date,
      notes: text,
    };
  }

  if (REGEX.taskIntent.test(text)) {
    return {
      intent: "create_task",
      category,
      title: text,
      date,
      notes: text,
    };
  }

  if (REGEX.queryIntent.test(text)) {
    return {
      intent: "query_stats",
      category,
      title: text,
      date,
      notes: text,
    };
  }

  return {
    intent: "unknown",
    category,
    title: text,
    date,
    notes: text,
  };
}

function normalizeParsed(data, rawText) {
  const parsed = data ?? {};
  const category = DOMAIN_CATEGORIES.includes(parsed.category)
    ? parsed.category
    : inferCategory(rawText);

  const numericAmount = typeof parsed.amount === "number"
    ? parsed.amount
    : Number(parsed.amount ?? 0);

  return {
    intent: parsed.intent ?? "unknown",
    category,
    title: parsed.title ?? rawText,
    amount: Number.isFinite(numericAmount) ? numericAmount : 0,
    type: parsed.type === "income" ? "income" : "expense",
    date: parsed.date ?? inferDate(rawText),
    notes: parsed.notes ?? rawText,
    rawText,
    parser: parsed.__source ?? "rules",
  };
}

async function parseWithOpenAI(text) {
  if (!client) {
    return null;
  }

  try {
    const response = await client.responses.create({
      model: env.openaiModel,
      input: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: text },
      ],
    });

    const raw = response.output_text ?? "";
    const parsed = safeJsonParse(raw);

    if (!parsed) {
      return null;
    }

    parsed.__source = "openai";
    return parsed;
  } catch {
    return null;
  }
}

export async function parseVoiceCommand(text) {
  const rawText = String(text ?? "").trim();
  if (!rawText) {
    return normalizeParsed({ intent: "unknown", title: "" }, "");
  }

  const llmParsed = await parseWithOpenAI(rawText);
  if (llmParsed) {
    return normalizeParsed(llmParsed, rawText);
  }

  const fallback = parseWithRules(rawText);
  return normalizeParsed(fallback, rawText);
}
