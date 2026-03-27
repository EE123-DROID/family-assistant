import { createTransaction } from "../finance/finance.service.js";
import { createReminder } from "../reminders/reminders.service.js";
import { getDashboardStats } from "../stats/stats.service.js";
import { createTask } from "../tasks/tasks.service.js";
import { parseVoiceCommand } from "../llm/llm.service.js";

function inferFinanceCategory(text = "") {
  const value = String(text).toLowerCase();

  if (/(工资|薪资|salary)/.test(value)) return "salary";
  if (/(奖金|bonus)/.test(value)) return "bonus";
  if (/(投资|基金|股票|fund|stock|investment)/.test(value)) return "investment";
  if (/(打车|交通|地铁|公交|taxi|transport)/.test(value)) return "transport";
  if (/(买菜|吃饭|餐饮|food|meal)/.test(value)) return "food";
  if (/(购物|买|shopping|purchase)/.test(value)) return "shopping";

  return "other";
}

export async function parseCommand(text) {
  return parseVoiceCommand(text);
}

export async function executeCommand(text) {
  const parsed = await parseVoiceCommand(text);

  switch (parsed.intent) {
    case "create_transaction": {
      const amount = parsed.amount > 0 ? parsed.amount : 0;
      if (!amount) {
        return {
          parsed,
          result: null,
          message: "\u7f3a\u5c11\u91d1\u989d\uff0c\u8bf7\u5728\u6307\u4ee4\u4e2d\u8865\u5145\u91d1\u989d\u3002",
        };
      }

      const transaction = await createTransaction({
        type: parsed.type,
        category: inferFinanceCategory(parsed.rawText || parsed.notes),
        amount,
        date: parsed.date,
        description: parsed.notes,
        source: "voice",
      });

      return {
        parsed,
        result: transaction,
        message: `\u5df2\u8bb0\u5f55\u4ea4\u6613\uff1a${transaction.amount}\u5143`,
      };
    }

    case "create_task": {
      const task = await createTask({
        title: parsed.title,
        category: parsed.category,
        dueDate: parsed.date,
        notes: parsed.notes,
        status: "todo",
      });

      return {
        parsed,
        result: task,
        message: `\u5df2\u521b\u5efa\u5f85\u529e\uff1a${task.title}`,
      };
    }

    case "create_reminder": {
      const reminder = await createReminder({
        title: parsed.title,
        content: parsed.notes,
        date: parsed.date,
        remindAt: `${parsed.date}T09:00:00.000Z`,
        type: "info",
        channel: "voice",
      });

      return {
        parsed,
        result: reminder,
        message: `\u5df2\u521b\u5efa\u63d0\u9192\uff1a${reminder.title}`,
      };
    }

    case "query_stats": {
      const stats = await getDashboardStats();
      return {
        parsed,
        result: stats.summary,
        message: "\u5df2\u751f\u6210\u770b\u677f\u6458\u8981\u3002",
      };
    }

    default:
      return {
        parsed,
        result: null,
        message: "\u6682\u672a\u7406\u89e3\u8be5\u6307\u4ee4\uff0c\u8bf7\u8865\u5145\u91d1\u989d\u3001\u65e5\u671f\u6216\u52a8\u4f5c\u63cf\u8ff0\u3002",
      };
  }
}
