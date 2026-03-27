import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function parseArgs(argv) {
  const args = {};
  for (const arg of argv) {
    if (!arg.startsWith("--")) continue;
    const [key, ...rest] = arg.slice(2).split("=");
    if (rest.length === 0) {
      args[key] = true;
      continue;
    }
    args[key] = rest.join("=");
  }
  return args;
}

function isPrivateIPv4(ip) {
  if (!ip) return false;
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("192.168.")) return true;
  if (!ip.startsWith("172.")) return false;
  const second = Number(ip.split(".")[1]);
  return second >= 16 && second <= 31;
}

function pickLocalIPv4() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, infos] of Object.entries(interfaces)) {
    for (const info of infos ?? []) {
      if (info.family !== "IPv4" || info.internal) continue;
      if (!isPrivateIPv4(info.address)) continue;
      candidates.push({ name, ip: info.address });
    }
  }

  if (candidates.length === 0) return null;
  const preferred = candidates.find((item) => /Wi-?Fi|WLAN|Wireless/i.test(item.name));
  return (preferred ?? candidates[0]).ip;
}

function normalizeApiBase(raw) {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  const cleaned = raw.trim().replace(/\/+$/, "");
  try {
    const url = new URL(cleaned);
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function upsertEnv(filePath, key, value) {
  const exists = fs.existsSync(filePath);
  const lines = exists ? fs.readFileSync(filePath, "utf8").split(/\r?\n/) : [];
  const next = lines.filter((line) => !line.replace(/^\uFEFF/, "").startsWith(`${key}=`));
  next.push(`${key}=${value}`);
  const content = `${next.filter((line) => line.trim().length > 0).join("\n")}\n`;
  fs.writeFileSync(filePath, content, "utf8");
}

function resolveApiBase({ mode, ip, port, api }) {
  if (mode === "usb") {
    return `http://127.0.0.1:${port}`;
  }

  if (mode === "lan") {
    const localIp = ip || pickLocalIPv4();
    if (!localIp) {
      throw new Error("No private IPv4 found. Try --ip=192.168.x.x");
    }
    return `http://${localIp}:${port}`;
  }

  if (mode === "prod") {
    const normalized = normalizeApiBase(api);
    if (!normalized) {
      throw new Error("Mode prod requires a valid --api=https://your-domain");
    }
    return normalized;
  }

  throw new Error(`Unsupported mode: ${mode}`);
}

function printNextSteps(mode) {
  console.log("");
  console.log("Recommended next commands:");
  console.log("1) npm run dev:backend");
  if (mode === "usb") {
    console.log("2) adb reverse tcp:3001 tcp:3001");
    console.log("3) npm run mobile:sync:usb");
  } else if (mode === "lan") {
    console.log("2) npm run mobile:sync:lan");
  } else {
    console.log("2) npm run android:sync");
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const mode = String(args.mode ?? "lan").toLowerCase();
  const port = Number(args.port ?? 3001);
  const writeBackendEnv = Boolean(args["write-backend-env"]);

  const apiBase = resolveApiBase({
    mode,
    ip: args.ip,
    port,
    api: args.api
  });

  const root = process.cwd();
  const frontendEnvPath = path.join(root, ".env");
  upsertEnv(frontendEnvPath, "VITE_API_BASE_URL", apiBase);

  console.log(`Updated ${frontendEnvPath}`);
  console.log(`VITE_API_BASE_URL=${apiBase}`);

  if (writeBackendEnv) {
    const backendEnvPath = path.join(root, "backend", ".env");
    upsertEnv(backendEnvPath, "HOST", mode === "usb" ? "127.0.0.1" : "0.0.0.0");
    upsertEnv(backendEnvPath, "PORT", String(port));
    upsertEnv(backendEnvPath, "FRONTEND_ORIGINS", "*");
    console.log(`Updated ${backendEnvPath}`);
  }

  printNextSteps(mode);
}

try {
  main();
} catch (error) {
  console.error(`[switch-env] ${error.message}`);
  process.exit(1);
}
