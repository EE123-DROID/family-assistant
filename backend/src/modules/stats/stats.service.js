import { store } from "../../core/store.js";
import { monthKey, recentMonthKeys, toIsoDate } from "../../shared/date.js";

function startOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export async function getDashboardStats() {
  const data = await store.read();

  const monthStart = toIsoDate(startOfMonth());
  const monthTransactions = data.transactions.filter((item) => item.date >= monthStart);

  const totalIncome = monthTransactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);

  const totalExpense = monthTransactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  const todoCount = data.tasks.filter((task) => task.status === "todo").length;

  const monthlyTemplate = recentMonthKeys(6).map((month) => ({
    month,
    income: 0,
    expense: 0,
  }));

  const monthlyMap = new Map(monthlyTemplate.map((item) => [item.month, item]));

  for (const transaction of data.transactions) {
    const key = monthKey(transaction.date);
    const target = monthlyMap.get(key);

    if (!target) {
      continue;
    }

    if (transaction.type === "income") {
      target.income += transaction.amount;
    } else {
      target.expense += transaction.amount;
    }
  }

  const expenseByCategoryMap = new Map();
  for (const item of monthTransactions.filter((it) => it.type === "expense")) {
    const current = expenseByCategoryMap.get(item.category) ?? 0;
    expenseByCategoryMap.set(item.category, current + item.amount);
  }

  const expenseByCategory = [...expenseByCategoryMap.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const recentTransactions = [...data.transactions]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  const upcomingReminders = [...data.reminders]
    .filter((item) => item.date >= toIsoDate())
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);

  return {
    summary: {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      todoCount,
    },
    monthlyTrend: [...monthlyMap.values()],
    expenseByCategory,
    recentTransactions,
    upcomingReminders,
  };
}
