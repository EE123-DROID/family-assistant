# 基于大模型的家庭事务管理智能助手

本仓库目前包含：

- 前端（React + Vite + 移动端友好 UI）
- 后端（Node.js + Express，模块化 API）

## 课题对照（当前版本）

已实现基础后端能力（可演示）：

- 事务分类与状态管理（`tasks`）
- 家庭收支记录与模拟自动同步（`finance`）
- 统计看板数据聚合（`stats`）
- 语音文本指令解析与执行（`voice + llm`）
- 重要提醒管理（`reminders`）

前端已接入：

- 语音输入确认后调用后端 `POST /api/voice/execute`

## 快速启动

### 1) 启动前端

```bash
npm install
npm run dev
```

默认地址：`http://localhost:5173`

### 2) 启动后端

```bash
cd backend
npm install
npm run dev
```

默认地址：`http://0.0.0.0:3001`

可选：复制 `backend/.env.example` 为 `.env` 并配置：

- `OPENAI_API_KEY`（配置后启用大模型解析）
- `OPENAI_MODEL`（默认 `gpt-5-mini`）
- `HOST`（默认 `0.0.0.0`，真机联调必需）
- `FRONTEND_ORIGINS`（默认 `*`，开发便捷；生产建议收紧）

### 3) 前端连接后端

前端默认读取：`VITE_API_BASE_URL=http://localhost:3001`

如需修改，可在前端根目录 `.env` 设置：

```bash
VITE_API_BASE_URL=http://localhost:3001
```

推荐直接使用一键环境切换命令（见下文），避免手改 `.env`。

## Android 真机联调

### 环境切换矩阵（重构后）

- `npm run env:usb`
  - 前端 API 地址：`http://127.0.0.1:3001`
  - 场景：USB 连线 + `adb reverse`
- `npm run env:lan`
  - 前端 API 地址：自动探测 `http://<局域网IP>:3001`
  - 场景：手机和电脑在同一 Wi-Fi
- `npm run env:prod -- --api=https://api.example.com`
  - 前端 API 地址：公网地址
  - 场景：发布包/远程部署

### 手机开发常用命令

局域网模式（默认）：

```bash
npm run mobile:open
```

USB 模式：

```bash
adb reverse tcp:3001 tcp:3001
npm run mobile:open:usb
```

分步执行（LAN）：

```bash
npm run env:lan
npm run android:sync
npm run android:open
```

分步执行（USB）：

```bash
npm run env:usb
npm run android:sync
npm run android:open
```

公网 API（为后续发布做准备）：

```bash
npm run env:prod -- --api=https://api.example.com
npm run android:sync
```

手机联调基础条件：

1. 后端保持运行（`npm run dev:backend`）
2. LAN 模式下手机与电脑同一 Wi-Fi
3. Windows 防火墙放行 3001 端口
4. USB 模式下每次重新插线后重新执行 `adb reverse tcp:3001 tcp:3001`

已完成的 Android 网络配置（开发环境）：

- `capacitor.config.json` 已开启 `server.cleartext`
- `AndroidManifest.xml` 已开启 `usesCleartextTraffic`
- 新增 `network_security_config.xml` 允许 HTTP 明文请求

## 后端模块结构

```text
backend/src/modules/
  tasks/       # 通用事务（分类/状态）
  finance/     # 收支、账户、自动同步
  reminders/   # 提醒管理
  stats/       # 可视化统计数据聚合
  voice/       # 语音指令执行入口
  llm/         # 大模型自然语言理解（含规则兜底）
```

## 分模块迭代建议（毕设推进）

1. M1 基础事务引擎（已完成）
2. M2 财务子系统增强（账户、投资、保险、借贷明细）
3. M3 健康子系统（就诊记录、体检报告、健身计划）
4. M4 教育子系统（培训支出、图书玩具、重要事项）
5. M5 出差与家居子系统（差旅、发票、保修维护）
6. M6 智能增强（知识库检索、资源调度、语音提醒任务调度）

## 说明

当前后端存储使用 `backend/data/store.json`，便于演示与快速开发。后续可平滑替换为 MySQL / PostgreSQL。
