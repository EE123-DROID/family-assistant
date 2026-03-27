import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Activity, Heart, Dumbbell, FileText } from "lucide-react";
import {
  fetchCheckups,
  fetchFitnessPlans,
  fetchHealthOverview,
  fetchMedicalRecords,
  type Checkup,
  type FitnessPlan,
  type HealthOverview,
  type MedicalRecord,
} from "../lib/api";
import { zhText } from "../lib/locale";
import { toast } from "sonner";

export default function Health() {
  const [overview, setOverview] = useState<HealthOverview | null>(null);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [checkups, setCheckups] = useState<Checkup[]>([]);
  const [fitnessPlans, setFitnessPlans] = useState<FitnessPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [ov, records, checks, plans] = await Promise.all([
          fetchHealthOverview(),
          fetchMedicalRecords(),
          fetchCheckups(),
          fetchFitnessPlans(),
        ]);
        setOverview(ov);
        setMedicalRecords(records);
        setCheckups(checks);
        setFitnessPlans(plans);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "健康数据加载失败");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  if (loading || !overview) {
    return <div className="text-sm text-gray-500">正在加载健康数据...</div>;
  }

  const latestMetric = overview.metrics[overview.metrics.length - 1];
  const weeklySteps = overview.weeklySteps.map((item) => ({
    ...item,
    dayLabel: zhText(item.day),
  }));

  return (
    <div className="space-y-4">
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4 text-xs">
          <TabsTrigger value="overview">总览</TabsTrigger>
          <TabsTrigger value="medical">病历</TabsTrigger>
          <TabsTrigger value="checkup">体检</TabsTrigger>
          <TabsTrigger value="fitness">健身</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <Activity className="h-3 w-3 mr-1" /> 体重
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-blue-600">{latestMetric?.weight ?? 0} 公斤</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <Heart className="h-3 w-3 mr-1" /> 心率
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-red-600">{latestMetric?.heartRate ?? 0} 次/分</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <Dumbbell className="h-3 w-3 mr-1" /> 计划数
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-green-600">{overview.summary.fitnessPlanCount}</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">健康趋势</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={overview.metrics.map((m) => ({ ...m, label: m.date.slice(5) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="weight" stroke="#3b82f6" name="体重" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="heartRate" stroke="#ef4444" name="心率" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="medical">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">就医记录</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {medicalRecords.map((record) => (
                  <div key={record.id} className="p-3 border rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <div>
                          <p className="text-sm font-medium">{zhText(record.diagnosis)}</p>
                          <p className="text-xs text-gray-500">{zhText(record.member)} · {zhText(record.hospital)} · {zhText(record.department)}</p>
                        </div>
                      </div>
                      <span className="text-xs text-gray-500">{record.date}</span>
                    </div>
                    <p className="text-xs text-gray-600">医生：{record.doctor}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="checkup">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">体检报告</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {checkups.map((checkup) => (
                  <div key={checkup.id} className="p-3 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{zhText(checkup.type)}</p>
                        <p className="text-xs text-gray-500">{zhText(checkup.member)} · {zhText(checkup.hospital)} · {checkup.date}</p>
                      </div>
                      <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-700">{checkup.result || "暂无"}</span>
                    </div>
                    <p className="text-xs text-gray-600">{checkup.notes}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fitness" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">每周步数</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={weeklySteps}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="dayLabel" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="steps" fill="#3b82f6" name="步数" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">健身计划</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {fitnessPlans.map((plan) => (
                  <div key={plan.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{zhText(plan.member)}</p>
                        <p className="text-xs text-gray-500">{zhText(plan.plan)} · {zhText(plan.frequency)}</p>
                      </div>
                      <span className="text-xs font-medium text-blue-600">{plan.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${plan.progress}%` }}></div>
                    </div>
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
