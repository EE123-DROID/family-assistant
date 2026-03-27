import { Link, Outlet, useLocation } from "react-router";
import { Home, Wallet, Heart, GraduationCap, Plane, Sofa, Mic, Bell } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "./ui/button";
import { VoiceInput } from "./VoiceInput";
import { fetchDueReminders, type Reminder } from "../lib/api";
import { toast } from "sonner";

const navItems = [
  { path: "/", icon: Home, label: "首页" },
  { path: "/finance", icon: Wallet, label: "财务" },
  { path: "/health", icon: Heart, label: "健康" },
  { path: "/education", icon: GraduationCap, label: "教育" },
  { path: "/travel", icon: Plane, label: "出差" },
  { path: "/appliance", icon: Sofa, label: "家居" },
];

function speakReminder(reminder: Reminder) {
  if (typeof window === "undefined" || typeof window.speechSynthesis === "undefined") {
    return;
  }

  const utterance = new SpeechSynthesisUtterance(`${reminder.title}. ${reminder.content}`);
  utterance.lang = "zh-CN";
  utterance.rate = 1;
  window.speechSynthesis.speak(utterance);
}

export function Layout() {
  const location = useLocation();
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const currentPage = useMemo(
    () => navItems.find((item) => item.path === location.pathname),
    [location.pathname],
  );

  const pollDueReminders = async () => {
    try {
      const due = await fetchDueReminders(true);
      setPendingCount(due.length);

      if (due.length > 0) {
        due.forEach((reminder) => {
          toast.message(`提醒：${reminder.title}`);
          speakReminder(reminder);
        });
      }
    } catch {
      // silent in mobile polling loop
    }
  };

  useEffect(() => {
    void pollDueReminders();

    const timer = window.setInterval(() => {
      void pollDueReminders();
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-lg font-bold text-blue-600">家庭助手</h1>
          <p className="text-xs text-gray-500">{currentPage?.label || "首页"}</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="icon" className="relative" onClick={() => void pollDueReminders()}>
            <Bell className="h-5 w-5" />
            {pendingCount > 0 && <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>}
          </Button>
          <Button onClick={() => setVoiceOpen(true)} size="icon" className="bg-blue-600 hover:bg-blue-700">
            <Mic className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pb-20">
        <div className="p-4">
          <Outlet />
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 py-2 z-20">
        <div className="grid grid-cols-6 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path}>
                <div
                  className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg transition-colors ${
                    isActive ? "bg-blue-50 text-blue-600" : "text-gray-600"
                  }`}
                >
                  <Icon className={`h-5 w-5 ${isActive ? "mb-1" : "mb-0.5"}`} />
                  <span className={`text-[10px] ${isActive ? "font-medium" : ""}`}>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      <VoiceInput open={voiceOpen} onOpenChange={setVoiceOpen} />
    </div>
  );
}
