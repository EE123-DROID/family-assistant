import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Button } from "../components/ui/button";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { DollarSign, TrendingUp, Wallet } from "lucide-react";
import {
  createTransaction,
  fetchAccounts,
  fetchFinanceOverview,
  fetchInsurances,
  fetchInvestments,
  fetchLoans,
  fetchTransactions,
  syncFinance,
  type Account,
  type FinanceOverview,
  type Insurance,
  type Investment,
  type Loan,
  type Transaction,
} from "../lib/api";
import { zhText } from "../lib/locale";
import { toast } from "sonner";

function currency(value: number) {
  return `¥${value.toLocaleString()}`;
}

export default function Finance() {
  const [overview, setOverview] = useState<FinanceOverview | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [insurances, setInsurances] = useState<Insurance[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = async () => {
    setLoading(true);
    try {
      const [ov, txns, ac, inv, ins, ln] = await Promise.all([
        fetchFinanceOverview(),
        fetchTransactions(),
        fetchAccounts(),
        fetchInvestments(),
        fetchInsurances(),
        fetchLoans(),
      ]);
      setOverview(ov);
      setTransactions(txns);
      setAccounts(ac);
      setInvestments(inv);
      setInsurances(ins);
      setLoans(ln);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "财务数据加载失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
  }, []);

  const quickExpense = async () => {
    try {
      await createTransaction({
        type: "expense",
        category: "shopping",
        amount: 99,
        account: accounts[0]?.name ?? "现金",
        accountId: accounts[0]?.id,
        description: "手机端快速记一笔",
      });
      toast.success("已新增交易");
      await reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "新增失败");
    }
  };

  const doSync = async () => {
    try {
      await syncFinance();
      toast.success("自动同步完成");
      await reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "同步失败");
    }
  };

  const expenseData = useMemo(() => overview?.expenseTrend ?? [], [overview]);
  const incomeData = useMemo(() => overview?.incomeTrend ?? [], [overview]);

  if (loading || !overview) {
    return <div className="text-sm text-gray-500">正在加载财务数据...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button size="sm" onClick={quickExpense}>快速记支出</Button>
        <Button size="sm" variant="outline" onClick={doSync}>自动同步</Button>
      </div>

      <Tabs defaultValue="income" className="w-full">
        <TabsList className="grid w-full grid-cols-5 text-xs">
          <TabsTrigger value="income">收支</TabsTrigger>
          <TabsTrigger value="accounts">账户</TabsTrigger>
          <TabsTrigger value="investment">投资</TabsTrigger>
          <TabsTrigger value="insurance">保险</TabsTrigger>
          <TabsTrigger value="loans">借贷</TabsTrigger>
        </TabsList>

        <TabsContent value="income" className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <DollarSign className="h-3 w-3 mr-1" />
                  本月收入
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-green-600">{currency(overview.summary.monthIncome)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <DollarSign className="h-3 w-3 mr-1" />
                  本月支出
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-red-600">{currency(overview.summary.monthExpense)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  本月结余
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-blue-600">{currency(overview.summary.monthBalance)}</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">收入趋势</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={incomeData.map((i) => ({ ...i, monthLabel: i.month.slice(5) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="salary" stroke="#3b82f6" name="工资" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="bonus" stroke="#10b981" name="奖金" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="investment" stroke="#8b5cf6" name="投资收益" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">支出结构</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={expenseData.map((i) => ({ ...i, monthLabel: i.month.slice(5) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="food" fill="#3b82f6" name="餐饮" stackId="a" />
                  <Bar dataKey="transport" fill="#10b981" name="交通" stackId="a" />
                  <Bar dataKey="shopping" fill="#f59e0b" name="购物" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">最近交易</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {transactions.slice(0, 8).map((item) => (
                  <div key={item.id} className="flex justify-between border-b pb-2 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{zhText(item.description || item.category)}</p>
                      <p className="text-xs text-gray-500">{item.date} · {zhText(item.account)}</p>
                    </div>
                    <p className={`text-sm font-bold ${item.type === "income" ? "text-green-600" : "text-red-600"}`}>
                      {item.type === "income" ? "+" : "-"}{currency(item.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accounts">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">账户列表 · 总资产 {currency(overview.summary.totalAssets)}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {accounts.map((item) => (
                  <div key={item.id} className="flex justify-between p-3 border rounded-lg">
                    <div>
                      <p className="text-sm font-medium">{zhText(item.name)}</p>
                      <p className="text-xs text-gray-500">{item.institution} · {zhText(item.type)}</p>
                    </div>
                    <p className={`text-base font-bold ${item.balance >= 0 ? "text-green-600" : "text-red-600"}`}>{currency(item.balance)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="investment">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">投资组合</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {investments.map((item) => (
                  <div key={item.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-1">
                      <p className="text-sm font-medium">{zhText(item.name)}</p>
                      <p className="text-sm text-blue-600 font-bold">{currency(item.currentValue)}</p>
                    </div>
                    <p className="text-xs text-gray-500">
                      成本 {currency(item.amount)} · 风险等级 {zhText(item.riskLevel)} · 收益率 {item.profitRate > 0 ? "+" : ""}{item.profitRate}%
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insurance">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">保险保单</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {insurances.map((item) => (
                  <div key={item.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-1">
                      <p className="text-sm font-medium">{zhText(item.name)}</p>
                      <p className="text-sm font-bold text-blue-600">{currency(item.premium)}/年</p>
                    </div>
                    <p className="text-xs text-gray-500">{item.company} · 被保人 {item.insured} · 到期 {item.expiry}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="loans">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">借贷往来</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {loans.map((item) => (
                  <div key={item.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-1">
                      <p className="text-sm font-medium">{zhText(item.name)}</p>
                      <p className="text-sm font-bold text-orange-600">待还 {currency(item.outstanding)}</p>
                    </div>
                    <p className="text-xs text-gray-500">{zhText(item.direction)} · {zhText(item.status)} · {item.date}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
