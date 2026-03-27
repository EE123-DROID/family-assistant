import os from "node:os";
import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const out = {};
  for (const arg of argv) {
    if (!arg.startsWith("--")) continue;
    const [k, v] = arg.slice(2).split("=");
    out[k] = v ?? true;
  }
  return out;
}

function isPrivateIPv4(ip) {
  if (!ip) return false;
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("192.168.")) return true;

  if (ip.startsWith("172.")) {
    const second = Number(ip.split(".")[1]);
    return second >= 16 && second <= 31;
  }

  return false;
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

function upsertEnv(filepath, key, value) {
  const exists = fs.existsSync(filepath);
  const lines = exists ? fs.readFileSync(filepath, "utf8").split(/\r?\n/) : [];

  const next = lines.filter((line) => !line.replace(/^\uFEFF/, "").startsWith(`${key}=`));
  next.push(`${key}=${value}`);
  const content = `${next.filter((line) => line.trim().length > 0).join("\n")}\n`;
  fs.writeFileSync(filepath, content, "utf8");
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = process.cwd();

  const ip = args.ip || pickLocalIPv4();
  if (!ip) {
    console.error("No private IPv4 found. Use --ip=YOUR_IP");
    process.exit(1);
  }

  const port = Number(args.port ?? 3001);
  const apiBase = `http://${ip}:${port}`;

  const frontendEnvPath = path.join(root, ".env");
  upsertEnv(frontendEnvPath, "VITE_API_BASE_URL", apiBase);

  const backendEnvPath = path.join(root, "backend", ".env");
  if (args["write-backend-env"]) {
    upsertEnv(backendEnvPath, "HOST", "0.0.0.0");
    upsertEnv(backendEnvPath, "PORT", String(port));
    upsertEnv(backendEnvPath, "FRONTEND_ORIGINS", "*");
  }

  console.log(`Updated ${frontendEnvPath}`);
  console.log(`VITE_API_BASE_URL=${apiBase}`);
  if (args["write-backend-env"]) {
    console.log(`Updated ${backendEnvPath}`);
  }
  console.log("Tip: run `npm run android:sync` next.");
}

main();
