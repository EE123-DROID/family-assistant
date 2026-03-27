import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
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
import { Sofa, Wrench, Receipt, AlertCircle } from "lucide-react";
import {
  fetchApplianceOverview,
  fetchAppliances,
  fetchFurniture,
  fetchInvoices,
  fetchMaintenance,
  type ApplianceItem,
  type ApplianceOverview,
  type FurnitureItem,
  type Invoice,
  type Maintenance,
} from "../lib/api";
import { zhText, zhWarranty } from "../lib/locale";
import { toast } from "sonner";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b"];

function currency(value: number) {
  return `¥${value.toLocaleString()}`;
}

export default function Appliance() {
  const [overview, setOverview] = useState<ApplianceOverview | null>(null);
  const [furniture, setFurniture] = useState<FurnitureItem[]>([]);
  const [appliances, setAppliances] = useState<ApplianceItem[]>([]);
  const [maintenance, setMaintenance] = useState<Maintenance[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [ov, fu, ap, mt, iv] = await Promise.all([
          fetchApplianceOverview(),
          fetchFurniture(),
          fetchAppliances(),
          fetchMaintenance(),
          fetchInvoices(),
        ]);
        setOverview(ov);
        setFurniture(fu);
        setAppliances(ap);
        setMaintenance(mt);
        setInvoices(iv);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "家居数据加载失败");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  if (loading || !overview) {
    return <div className="text-sm text-gray-500">正在加载家居数据...</div>;
  }

  const categoryData = [
    { name: "家具", value: overview.summary.furnitureCount, color: COLORS[0] },
    { name: "家电", value: overview.summary.applianceCount, color: COLORS[1] },
    { name: "维护", value: overview.summary.maintenanceCount, color: COLORS[2] },
  ];

  return (
    <div className="space-y-4">
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4 text-xs">
          <TabsTrigger value="overview">总览</TabsTrigger>
          <TabsTrigger value="items">资产</TabsTrigger>
          <TabsTrigger value="maintenance">维护</TabsTrigger>
          <TabsTrigger value="invoices">发票</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-4 gap-3">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-gray-600 flex items-center"><Sofa className="h-3 w-3 mr-1" /> 家具</CardTitle></CardHeader>
              <CardContent><div className="text-base font-bold text-blue-600">{overview.summary.furnitureCount}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-gray-600 flex items-center"><Sofa className="h-3 w-3 mr-1" /> 家电</CardTitle></CardHeader>
              <CardContent><div className="text-base font-bold text-green-600">{overview.summary.applianceCount}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-gray-600 flex items-center"><Wrench className="h-3 w-3 mr-1" /> 维护</CardTitle></CardHeader>
              <CardContent><div className="text-base font-bold text-purple-600">{overview.summary.maintenanceCount}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-gray-600 flex items-center"><AlertCircle className="h-3 w-3 mr-1" /> 提醒</CardTitle></CardHeader>
              <CardContent><div className="text-base font-bold text-orange-600">{overview.alerts.length}</div></CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-sm">采购趋势</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={overview.purchaseTrend.map((item) => ({ ...item, monthLabel: item.month.slice(5) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="furniture" stroke="#3b82f6" name="家具" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="appliance" stroke="#10b981" name="家电" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">类别占比</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} outerRadius={55} dataKey="value">
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">到期提醒</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {overview.alerts.map((alert) => (
                  <div key={alert.id} className={`p-3 border-l-4 rounded-lg ${alert.priority === "high" ? "bg-red-50 border-red-500" : alert.priority === "medium" ? "bg-orange-50 border-orange-500" : "bg-blue-50 border-blue-500"}`}>
                    <div className="flex justify-between">
                      <div>
                        <p className="text-sm font-medium">{zhText(alert.item)}</p>
                        <p className="text-xs text-gray-600">{zhText(alert.type)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">{alert.date}</p>
                        <p className="text-xs font-medium">{alert.daysLeft} 天</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="items" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">家具清单</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {furniture.map((item) => (
                  <div key={item.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{zhText(item.name)}</p>
                        <p className="text-xs text-gray-500">{zhText(item.brand)} · {zhText(item.category)}</p>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">{zhText(item.status)}</span>
                    </div>
                    <p className="text-xs text-gray-500">{item.purchaseDate} · {currency(item.price)} · {zhWarranty(item.warranty)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">家电清单</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {appliances.map((item) => (
                  <div key={item.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{zhText(item.name)}</p>
                        <p className="text-xs text-gray-500">{zhText(item.model)} · {zhText(item.category)}</p>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">{zhText(item.status)}</span>
                    </div>
                    <p className="text-xs text-gray-500">{currency(item.price)} · 下次维护 {item.nextMaintenance || "暂无"}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance">
          <Card>
            <CardHeader><CardTitle className="text-sm">维护记录</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {maintenance.map((item) => (
                  <div key={item.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-2">
                      <p className="text-sm font-medium">{zhText(item.item)}</p>
                      <p className="text-sm font-bold text-purple-600">{item.cost > 0 ? currency(item.cost) : "免费"}</p>
                    </div>
                    <p className="text-xs text-gray-500">{zhText(item.type)} · {zhText(item.provider)} · {item.date}</p>
                    <p className="text-xs text-gray-600 mt-1">{item.notes}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices">
          <Card>
            <CardHeader><CardTitle className="text-sm">发票记录</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {invoices.map((invoice) => (
                  <div key={invoice.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{zhText(invoice.item)}</p>
                        <p className="text-xs text-gray-500">{zhText(invoice.seller)}</p>
                      </div>
                      <p className="text-sm font-bold text-blue-600">{currency(invoice.amount)}</p>
                    </div>
                    <p className="text-xs text-gray-500">{invoice.date} · {invoice.invoiceNo}</p>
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
