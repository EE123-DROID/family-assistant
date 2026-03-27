import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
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
import { Plane, MapPin, Calendar, DollarSign, Clock } from "lucide-react";
import { fetchTravelOverview, type TravelOverview } from "../lib/api";
import { zhText } from "../lib/locale";
import { toast } from "sonner";

function money(value: number) {
  return `¥${value.toLocaleString()}`;
}

export default function Travel() {
  const [overview, setOverview] = useState<TravelOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchTravelOverview();
        setOverview(data);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "出差数据加载失败");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  if (loading || !overview) {
    return <div className="text-sm text-gray-500">正在加载出差数据...</div>;
  }

  return (
    <div className="space-y-4">
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3 text-xs">
          <TabsTrigger value="overview">总览</TabsTrigger>
          <TabsTrigger value="upcoming">待出行</TabsTrigger>
          <TabsTrigger value="history">历史</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-4 gap-3">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-gray-600 flex items-center"><Plane className="h-3 w-3 mr-1" /> 本月行程</CardTitle></CardHeader>
              <CardContent><div className="text-base font-bold text-blue-600">{overview.summary.monthTripCount}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-gray-600 flex items-center"><DollarSign className="h-3 w-3 mr-1" /> 本月预算</CardTitle></CardHeader>
              <CardContent><div className="text-base font-bold text-green-600">{money(overview.summary.monthBudget)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-gray-600 flex items-center"><Clock className="h-3 w-3 mr-1" /> 年度天数</CardTitle></CardHeader>
              <CardContent><div className="text-base font-bold text-purple-600">{overview.summary.yearTravelDays}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-gray-600 flex items-center"><MapPin className="h-3 w-3 mr-1" /> 覆盖城市</CardTitle></CardHeader>
              <CardContent><div className="text-base font-bold text-orange-600">{overview.summary.cityCount}</div></CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-sm">差旅费用</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={overview.monthlyTrend.map((item) => ({ ...item, monthLabel: item.month.slice(5) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="budget" fill="#3b82f6" name="预算" stackId="a" />
                  <Bar dataKey="actualCost" fill="#10b981" name="实际" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">出行频次</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={150}>
                <LineChart data={overview.monthlyTrend.map((item) => ({ ...item, monthLabel: item.month.slice(5) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="trips" stroke="#3b82f6" strokeWidth={2} name="行程数" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">常去城市</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {overview.cities.map((city, index) => (
                  <div key={city.name} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 text-sm font-bold flex items-center justify-center">{index + 1}</div>
                      <div>
                        <p className="text-sm font-medium">{zhText(city.name)}</p>
                        <p className="text-xs text-gray-500">{city.trips} 次</p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-blue-600">{money(city.cost)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="upcoming">
          <Card>
            <CardHeader><CardTitle className="text-sm">待出行计划</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {overview.upcoming.map((trip) => (
                  <div key={trip.id} className="p-3 border border-blue-200 bg-blue-50 rounded-lg">
                    <div className="flex justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{zhText(trip.title)}</p>
                        <p className="text-xs text-gray-600">{zhText(trip.destination)}</p>
                      </div>
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">待出发</span>
                    </div>
                    <p className="text-xs text-gray-600 mb-1"><Calendar className="h-3 w-3 inline mr-1" />{trip.startDate} 至 {trip.endDate}</p>
                    <p className="text-xs text-gray-600"><DollarSign className="h-3 w-3 inline mr-1" />预算 {money(trip.budget)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader><CardTitle className="text-sm">历史行程</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {overview.history.map((trip) => (
                  <div key={trip.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{zhText(trip.title)}</p>
                        <p className="text-xs text-gray-600">{zhText(trip.destination)}</p>
                      </div>
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">已完成</span>
                    </div>
                    <p className="text-xs text-gray-600 mb-1">{trip.startDate} 至 {trip.endDate}</p>
                    <p className="text-xs text-gray-600">实际支出 {money(trip.actualCost)}</p>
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
