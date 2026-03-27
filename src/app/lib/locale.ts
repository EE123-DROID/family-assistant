const TEXT_MAP: Record<string, string> = {
  salary: "工资",
  bonus: "奖金",
  investment: "投资",
  fund: "基金",
  stock: "股票",
  bond: "债券",
  transport: "交通",
  food: "餐饮",
  shopping: "购物",
  tuition: "学费",
  books: "图书",
  activities: "活动",
  other: "其他",
  general: "通用",
  debit: "借记账户",
  credit: "信用账户",
  wallet: "钱包",
  cash: "现金",
  low: "低",
  medium: "中",
  high: "高",
  active: "有效",
  expired: "已到期",
  paused: "暂停",
  lend: "出借",
  borrow: "借入",
  ongoing: "进行中",
  closed: "已结清",
  todo: "待办",
  done: "已完成",
  cancelled: "已取消",
  upcoming: "待出发",
  normal: "正常",
  maintenance: "维护",
  "maintenance due": "维护到期",
  "warranty expiry": "保修到期",
  electronic: "电子",
  business: "商务",
  family: "家庭",
  "Family Member": "家庭成员",
  Course: "课程",
  Book: "图书",
  Toy: "玩具",
  Event: "事项",
  Investment: "投资",
  Insurance: "保险",
  Loan: "借贷",
  Furniture: "家具",
  Appliance: "家电",
  Account: "账户",
  General: "常规",
  "ICBC Debit": "工行借记卡",
  "Mock bank sync purchase": "银行同步消费",
  "Mock fund income": "基金收益入账",
  Mon: "周一",
  Tue: "周二",
  Wed: "周三",
  Thu: "周四",
  Fri: "周五",
  Sat: "周六",
  Sun: "周日",
};

export function zhText(value?: string | null): string {
  if (!value) {
    return "";
  }
  const key = String(value).trim();
  return TEXT_MAP[key] ?? key;
}

export function zhWarranty(value?: string | null): string {
  if (!value) {
    return "暂无";
  }

  return String(value)
    .replace(/(\d+)\s*years?/gi, "$1年")
    .replace(/(\d+)\s*months?/gi, "$1个月");
}
