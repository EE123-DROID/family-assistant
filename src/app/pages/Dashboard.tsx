import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp, TrendingDown, Wallet, AlertCircle } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  fetchDashboardStats,
  searchKnowledge,
  type DashboardStats,
  type KnowledgeArticle,
} from "../lib/api";
import { zhText } from "../lib/locale";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6"];

const TXT = {
  loading: "\u6b63\u5728\u52a0\u8f7d\u770b\u677f\u6570\u636e...",
  loadFailed: "\u770b\u677f\u52a0\u8f7d\u5931\u8d25\uff1a",
  income: "\u672c\u6708\u6536\u5165",
  expense: "\u672c\u6708\u652f\u51fa",
  balance: "\u672c\u6708\u7ed3\u4f59",
  todos: "\u5f85\u529e\u4e8b\u9879",
  trend: "\u6536\u652f\u8d8b\u52bf",
  category: "\u652f\u51fa\u5206\u7c7b",
  recentTx: "\u6700\u8fd1\u4ea4\u6613",
  reminders: "\u91cd\u8981\u63d0\u9192",
  lineIncome: "\u6536\u5165",
  lineExpense: "\u652f\u51fa",
} as const;

function formatAmount(amount: number) {
  return `\uFFE5${amount.toLocaleString()}`;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [knowledgeQuery, setKnowledgeQuery] = useState("");
  const [knowledgeLoading, setKnowledgeLoading] = useState(false);
  const [knowledgeResults, setKnowledgeResults] = useState<KnowledgeArticle[]>([]);

  useEffect(() => {
    let active = true;

    fetchDashboardStats()
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "看板加载失败");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const monthlyData = useMemo(
    () =>
      (data?.monthlyTrend ?? []).map((item) => ({
        ...item,
        monthLabel: item.month.slice(5),
      })),
    [data],
  );

  const categoryData = useMemo(
    () =>
      (data?.expenseByCategory ?? []).map((item, index) => ({
        ...item,
        name: zhText(item.name),
        color: COLORS[index % COLORS.length],
      })),
    [data],
  );

  const handleKnowledgeSearch = async () => {
    if (!knowledgeQuery.trim()) {
      setKnowledgeResults([]);
      return;
    }

    setKnowledgeLoading(true);
    try {
      const result = await searchKnowledge(knowledgeQuery.trim());
      setKnowledgeResults(result);
    } catch (err) {
      setKnowledgeResults([]);
      setError(err instanceof Error ? err.message : "知识搜索失败");
    } finally {
      setKnowledgeLoading(false);
    }
  };

  if (loading) {
    return <div className="text-sm text-gray-500">{TXT.loading}</div>;
  }

  if (error || !data) {
    return (
      <div className="text-sm text-red-600">
        {TXT.loadFailed}
        {error ?? "未知错误"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-gray-600 flex items-center">
              <TrendingUp className="h-3 w-3 mr-1" />
              {TXT.income}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-green-600">{formatAmount(data.summary.totalIncome)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-gray-600 flex items-center">
              <TrendingDown className="h-3 w-3 mr-1" />
              {TXT.expense}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-red-600">{formatAmount(data.summary.totalExpense)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-gray-600 flex items-center">
              <Wallet className="h-3 w-3 mr-1" />
              {TXT.balance}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-blue-600">{formatAmount(data.summary.balance)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-gray-600 flex items-center">
              <AlertCircle className="h-3 w-3 mr-1" />
              {TXT.todos}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-orange-600">{data.summary.todoCount}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{TXT.trend}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="monthLabel" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="income" stroke="#10b981" name={TXT.lineIncome} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="expense" stroke="#ef4444" name={TXT.lineExpense} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{TXT.category}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                outerRadius={60}
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{TXT.recentTx}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.recentTransactions.map((transaction) => (
              <div
                key={transaction.id}
                className="flex items-center justify-between pb-3 border-b border-gray-100 last:border-0"
              >
                <div>
                  <p className="text-sm font-medium">{zhText(transaction.description || transaction.category)}</p>
                  <p className="text-xs text-gray-500">{transaction.date}</p>
                </div>
                <div
                  className={`text-sm font-bold ${
                    transaction.type === "income" ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {transaction.type === "income" ? "+" : "-"}
                  {formatAmount(transaction.amount)}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{TXT.reminders}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.upcomingReminders.map((reminder) => (
              <div
                key={reminder.id}
                className={`p-3 rounded-lg border-l-4 ${
                  reminder.type === "warning"
                    ? "bg-orange-50 border-orange-500"
                    : "bg-blue-50 border-blue-500"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium">{zhText(reminder.title)}</p>
                    <p className="text-xs text-gray-500 mt-1">{reminder.date}</p>
                  </div>
                  <AlertCircle
                    className={`h-4 w-4 flex-shrink-0 ml-2 ${
                      reminder.type === "warning" ? "text-orange-600" : "text-blue-600"
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">知识库检索</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="请输入要查询的家庭管理问题..."
                value={knowledgeQuery}
                onChange={(event) => setKnowledgeQuery(event.target.value)}
              />
              <Button
                type="button"
                onClick={() => void handleKnowledgeSearch()}
                disabled={knowledgeLoading}
              >
                {knowledgeLoading ? "检索中..." : "搜索"}
              </Button>
            </div>

            {knowledgeResults.length > 0 && (
              <div className="space-y-2">
                {knowledgeResults.slice(0, 3).map((item) => (
                  <div key={item.id} className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-gray-500 mt-1">{item.scene}</p>
                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">{item.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
