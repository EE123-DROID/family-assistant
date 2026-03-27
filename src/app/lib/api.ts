const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  message?: string;
};

type RequestMethod = "GET" | "POST" | "PATCH" | "DELETE";

async function request<T>(path: string, method: RequestMethod = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("无法连接后端，请确认手机与电脑同一网络且后端已启动");
  }

  let payload: ApiEnvelope<T>;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new Error("后端响应异常，请稍后重试");
  }

  if (!response.ok || !payload.success) {
    throw new Error(payload.message ?? "请求失败");
  }

  return payload.data;
}

export const api = {
  get: <T>(path: string) => request<T>(path, "GET"),
  post: <T>(path: string, body?: unknown) => request<T>(path, "POST", body),
  patch: <T>(path: string, body?: unknown) => request<T>(path, "PATCH", body),
  del: <T>(path: string) => request<T>(path, "DELETE"),
};

export type VoiceExecuteResult = {
  parsed: {
    intent: string;
    category: string;
    title: string;
    amount: number;
    type: "income" | "expense";
    date: string;
    notes: string;
    rawText: string;
    parser: string;
  };
  result: unknown;
  message: string;
};

export const executeVoiceCommand = (text: string) =>
  api.post<VoiceExecuteResult>("/api/voice/execute", { text });

export type DashboardStats = {
  summary: {
    totalIncome: number;
    totalExpense: number;
    balance: number;
    todoCount: number;
  };
  monthlyTrend: Array<{ month: string; income: number; expense: number }>;
  expenseByCategory: Array<{ name: string; value: number }>;
  recentTransactions: Array<{
    id: string;
    type: "income" | "expense";
    category: string;
    amount: number;
    description: string;
    date: string;
    createdAt: string;
  }>;
  upcomingReminders: Array<{ id: string; title: string; content: string; date: string; type: "info" | "warning" }>;
};

export const fetchDashboardStats = () => api.get<DashboardStats>("/api/stats/dashboard");

export type Reminder = {
  id: string;
  title: string;
  content: string;
  date: string;
  remindAt: string;
  type: "info" | "warning";
  channel: string;
  spokenAt: string | null;
};

export const fetchReminders = () => api.get<Reminder[]>("/api/reminders");
export const fetchDueReminders = (ack = false) =>
  api.get<Reminder[]>(`/api/reminders/due${ack ? "?ack=1" : ""}`);
export const createReminder = (payload: Partial<Reminder> & { title: string }) =>
  api.post<Reminder>("/api/reminders", payload);

export type FinanceOverview = {
  summary: {
    monthIncome: number;
    monthExpense: number;
    monthBalance: number;
    totalAssets: number;
    accountCount: number;
    investmentCount: number;
    insuranceCount: number;
    loanCount: number;
  };
  incomeTrend: Array<{ month: string; salary: number; bonus: number; investment: number; other: number }>;
  expenseTrend: Array<{ month: string; food: number; transport: number; shopping: number; other: number }>;
  expenseByCategory: Array<{ name: string; value: number }>;
};

export type Transaction = {
  id: string;
  type: "income" | "expense";
  category: string;
  amount: number;
  account?: string;
  accountId?: string | null;
  description: string;
  date: string;
  source: string;
  createdAt: string;
};

export type Account = {
  id: string;
  name: string;
  type: "debit" | "credit" | "wallet" | "cash" | "investment";
  balance: number;
  currency: string;
  institution: string;
};

export type Investment = {
  id: string;
  name: string;
  type: "fund" | "stock" | "bond" | "cash" | "other";
  amount: number;
  currentValue: number;
  profitRate: number;
  riskLevel: "low" | "medium" | "high";
};

export type Insurance = {
  id: string;
  name: string;
  company: string;
  premium: number;
  expiry: string;
  insured: string;
  status: "active" | "expired" | "paused";
  notes: string;
};

export type Loan = {
  id: string;
  name: string;
  direction: "lend" | "borrow";
  amount: number;
  outstanding: number;
  date: string;
  status: "ongoing" | "closed";
  notes: string;
};

export const fetchFinanceOverview = () => api.get<FinanceOverview>("/api/finance/overview");
export const fetchTransactions = () => api.get<Transaction[]>("/api/finance/transactions");
export const createTransaction = (payload: Partial<Transaction> & { type: "income" | "expense"; category: string; amount: number }) =>
  api.post<Transaction>("/api/finance/transactions", payload);
export const syncFinance = () => api.post<{ transactions: Transaction[]; log: unknown }>("/api/finance/sync");

export const fetchAccounts = () => api.get<Account[]>("/api/finance/accounts");
export const fetchInvestments = () => api.get<Investment[]>("/api/finance/investments");
export const fetchInsurances = () => api.get<Insurance[]>("/api/finance/insurances");
export const fetchLoans = () => api.get<Loan[]>("/api/finance/loans");

export type HealthOverview = {
  summary: {
    latestWeight: number;
    latestHeartRate: number;
    metricCount: number;
    medicalCount: number;
    checkupCount: number;
    fitnessPlanCount: number;
  };
  metrics: Array<{ id: string; member: string; date: string; weight: number; heartRate: number; bloodPressure: string }>;
  weeklySteps: Array<{ day: string; steps: number }>;
};

export type MedicalRecord = {
  id: string;
  member: string;
  date: string;
  hospital: string;
  department: string;
  diagnosis: string;
  doctor: string;
  notes: string;
};

export type Checkup = {
  id: string;
  member: string;
  date: string;
  type: string;
  hospital: string;
  result: string;
  notes: string;
};

export type FitnessPlan = {
  id: string;
  member: string;
  plan: string;
  frequency: string;
  progress: number;
};

export const fetchHealthOverview = () => api.get<HealthOverview>("/api/health/overview");
export const fetchMedicalRecords = () => api.get<MedicalRecord[]>("/api/health/medical-records");
export const fetchCheckups = () => api.get<Checkup[]>("/api/health/checkups");
export const fetchFitnessPlans = () => api.get<FitnessPlan[]>("/api/health/fitness-plans");

export type EducationOverview = {
  summary: {
    monthExpense: number;
    courseCount: number;
    bookCount: number;
    toyCount: number;
    eventCount: number;
  };
  expenseTrend: Array<{ month: string; tuition: number; books: number; activities: number; other: number }>;
  expenseByCategory: Array<{ name: string; value: number }>;
};

export type EducationExpense = { id: string; date: string; category: string; amount: number; description: string };
export type Course = { id: string; name: string; type: string; cost: number; frequency: string; progress: number };
export type Book = { id: string; title: string; category: string; purchaseDate: string; price: number; status: string };
export type Toy = { id: string; name: string; category: string; purchaseDate: string; price: number; condition: string };
export type EducationEvent = { id: string; title: string; date: string; category: string; notes: string; priority: string };

export const fetchEducationOverview = () => api.get<EducationOverview>("/api/education/overview");
export const fetchEducationExpenses = () => api.get<EducationExpense[]>("/api/education/expenses");
export const fetchCourses = () => api.get<Course[]>("/api/education/courses");
export const fetchBooks = () => api.get<Book[]>("/api/education/books");
export const fetchToys = () => api.get<Toy[]>("/api/education/toys");
export const fetchEducationEvents = () => api.get<EducationEvent[]>("/api/education/events");

export type TravelOverview = {
  summary: {
    monthTripCount: number;
    monthBudget: number;
    yearTravelDays: number;
    cityCount: number;
  };
  monthlyTrend: Array<{ month: string; trips: number; budget: number; actualCost: number }>;
  cities: Array<{ name: string; trips: number; cost: number }>;
  upcoming: Trip[];
  history: Trip[];
};

export type Trip = {
  id: string;
  title: string;
  type: string;
  startDate: string;
  endDate: string;
  destination: string;
  budget: number;
  actualCost: number;
  status: "upcoming" | "done" | "cancelled";
  notes: string;
};

export const fetchTravelOverview = () => api.get<TravelOverview>("/api/travel/overview");
export const fetchTrips = (status?: string) => api.get<Trip[]>(`/api/travel/trips${status ? `?status=${status}` : ""}`);

export type ApplianceOverview = {
  summary: {
    furnitureCount: number;
    applianceCount: number;
    maintenanceCount: number;
    invoiceCount: number;
  };
  purchaseTrend: Array<{ month: string; furniture: number; appliance: number; accessories: number }>;
  alerts: Array<{ id: string; item: string; type: string; date: string; daysLeft: number; priority: string }>;
};

export type FurnitureItem = { id: string; name: string; category: string; brand: string; purchaseDate: string; price: number; warranty: string; status: string };
export type ApplianceItem = { id: string; name: string; category: string; model: string; purchaseDate: string; price: number; warranty: string; nextMaintenance: string; status: string };
export type Maintenance = { id: string; item: string; type: string; date: string; cost: number; provider: string; notes: string };
export type Invoice = { id: string; item: string; seller: string; date: string; amount: number; invoiceNo: string; type: string };

export const fetchApplianceOverview = () => api.get<ApplianceOverview>("/api/appliance/overview");
export const fetchFurniture = () => api.get<FurnitureItem[]>("/api/appliance/furniture");
export const fetchAppliances = () => api.get<ApplianceItem[]>("/api/appliance/appliances");
export const fetchMaintenance = () => api.get<Maintenance[]>("/api/appliance/maintenance");
export const fetchInvoices = () => api.get<Invoice[]>("/api/appliance/invoices");

export type KnowledgeArticle = {
  id: string;
  scene: string;
  title: string;
  content: string;
  tags: string[];
};

export const searchKnowledge = (query: string) => api.get<KnowledgeArticle[]>(`/api/knowledge/search?q=${encodeURIComponent(query)}`);
