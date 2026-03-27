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
import { BookOpen, Package, Calendar, DollarSign } from "lucide-react";
import {
  fetchBooks,
  fetchCourses,
  fetchEducationEvents,
  fetchEducationExpenses,
  fetchEducationOverview,
  fetchToys,
  type Book,
  type Course,
  type EducationEvent,
  type EducationExpense,
  type EducationOverview,
  type Toy,
} from "../lib/api";
import { zhText } from "../lib/locale";
import { toast } from "sonner";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444"];

function currency(value: number) {
  return `¥${value.toLocaleString()}`;
}

export default function Education() {
  const [overview, setOverview] = useState<EducationOverview | null>(null);
  const [expenses, setExpenses] = useState<EducationExpense[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [toys, setToys] = useState<Toy[]>([]);
  const [events, setEvents] = useState<EducationEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [ov, exp, crs, bks, tys, evs] = await Promise.all([
          fetchEducationOverview(),
          fetchEducationExpenses(),
          fetchCourses(),
          fetchBooks(),
          fetchToys(),
          fetchEducationEvents(),
        ]);
        setOverview(ov);
        setExpenses(exp);
        setCourses(crs);
        setBooks(bks);
        setToys(tys);
        setEvents(evs);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "教育数据加载失败");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  if (loading || !overview) {
    return <div className="text-sm text-gray-500">正在加载教育数据...</div>;
  }
  const expenseByCategory = overview.expenseByCategory.map((item) => ({
    ...item,
    name: zhText(item.name),
  }));

  return (
    <div className="space-y-4">
      <Tabs defaultValue="expense" className="w-full">
        <TabsList className="grid w-full grid-cols-4 text-xs">
          <TabsTrigger value="expense">支出</TabsTrigger>
          <TabsTrigger value="books">图书</TabsTrigger>
          <TabsTrigger value="toys">玩具</TabsTrigger>
          <TabsTrigger value="events">事项</TabsTrigger>
        </TabsList>

        <TabsContent value="expense" className="space-y-4">
          <div className="grid grid-cols-4 gap-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <DollarSign className="h-3 w-3 mr-1" /> 本月支出
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-blue-600">{currency(overview.summary.monthExpense)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <BookOpen className="h-3 w-3 mr-1" /> 课程数
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-green-600">{overview.summary.courseCount}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <BookOpen className="h-3 w-3 mr-1" /> 图书数
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-purple-600">{overview.summary.bookCount}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-600 flex items-center">
                  <Package className="h-3 w-3 mr-1" /> 玩具数
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base font-bold text-orange-600">{overview.summary.toyCount}</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">教育支出趋势</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={overview.expenseTrend.map((item) => ({ ...item, monthLabel: item.month.slice(5) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="tuition" stroke="#3b82f6" name="学费" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="books" stroke="#10b981" name="图书" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="activities" stroke="#f59e0b" name="活动" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">支出占比</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie
                    data={expenseByCategory}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                    outerRadius={60}
                    dataKey="value"
                  >
                    {expenseByCategory.map((entry, index) => (
                      <Cell key={`cell-${entry.name}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">课程列表</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {courses.map((course) => (
                  <div key={course.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{zhText(course.name)}</p>
                        <p className="text-xs text-gray-500">{zhText(course.type)} · {zhText(course.frequency)}</p>
                      </div>
                      <span className="text-sm font-bold text-blue-600">{currency(course.cost)}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${course.progress}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="books">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">图书清单</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {books.map((book) => (
                  <div key={book.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <BookOpen className="h-8 w-8 text-blue-600" />
                      <div>
                        <p className="text-sm font-medium">{zhText(book.title)}</p>
                        <p className="text-xs text-gray-500">{zhText(book.category)} · {book.purchaseDate}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-blue-600">{currency(book.price)}</p>
                      <p className="text-xs text-gray-500">{zhText(book.status)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="toys">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">玩具清单</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {toys.map((toy) => (
                  <div key={toy.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between">
                      <div>
                        <p className="text-sm font-medium">{zhText(toy.name)}</p>
                        <p className="text-xs text-gray-500">{zhText(toy.category)} · {toy.purchaseDate}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-orange-600">{currency(toy.price)}</p>
                        <p className="text-xs text-gray-500">{zhText(toy.condition)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="events">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">重要事项</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {events.map((event) => (
                  <div
                    key={event.id}
                    className={`p-3 border-l-4 rounded-lg ${
                      event.priority === "high"
                        ? "bg-red-50 border-red-500"
                        : event.priority === "medium"
                        ? "bg-orange-50 border-orange-500"
                        : "bg-blue-50 border-blue-500"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-blue-600" />
                        <div>
                          <p className="text-sm font-medium">{zhText(event.title)}</p>
                          <p className="text-xs text-gray-600">{event.notes}</p>
                        </div>
                      </div>
                      <span className="text-xs text-gray-500">{zhText(event.category)}</span>
                    </div>
                    <p className="text-xs text-gray-500">{event.date}</p>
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
