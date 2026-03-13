import dotenv from "dotenv";
import type { AppConfig } from "./types.js";

dotenv.config();

function mustEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function intEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw || raw.trim() === "") return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid integer env var ${name}: ${raw}`);
  }
  return parsed;
}

function boolEnv(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (!raw || raw.trim() === "") return fallback;
  const value = raw.trim().toLowerCase();
  if (value === "1" || value === "true" || value === "yes" || value === "y") return true;
  if (value === "0" || value === "false" || value === "no" || value === "n") return false;
  throw new Error(`Invalid boolean env var ${name}: ${raw}`);
}

export function loadConfig(): AppConfig {
  return {
    privateKey: mustEnv("PRIVATE_KEY"),
    funderAddress: mustEnv("FUNDER_ADDRESS"),
    signatureType: intEnv("SIGNATURE_TYPE", 1),
    dryRun: boolEnv("DRY_RUN", false),
    listenHost: process.env.LISTEN_HOST?.trim() || "127.0.0.1",
    listenPort: intEnv("LISTEN_PORT", 8787),
    refreshMs: intEnv("REFRESH_MS", 800),
    maxLogLines: intEnv("MAX_LOG_LINES", 15),
  };
}
