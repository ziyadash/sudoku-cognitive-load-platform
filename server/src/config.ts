// config.ts - Centralized configuration for server paths and settings.
//
// The sessions directory is persisted in server/config.json (DATA_DIR key).
// Falls back to the DATA_DIR env var, then to server/sessions/ if neither is set.
//
// Use getSessionsRoot() everywhere instead of the static SESSIONS_ROOT export
// so that runtime changes via the admin UI take effect without a server restart.

import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { SurveyUrls, OwnerLinks } from "./models/Survey";

export type { SurveyUrls, OwnerLinks };

dotenv.config();

const CONFIG_FILE = path.join(__dirname, "..", "config.json");

interface ConfigFile {
  dataDir?: string;
  surveyUrls?: SurveyUrls;
  ownerLinks?: OwnerLinks;
}

function readConfigFile(): ConfigFile {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8")) as ConfigFile;
    }
  } catch {
    // ignore malformed file
  }
  return {};
}

export function writeDataDir(newPath: string): void {
  const current = readConfigFile();
  fs.writeFileSync(
    CONFIG_FILE,
    JSON.stringify({ ...current, dataDir: newPath }, null, 2),
    "utf-8"
  );
}

export function writeSurveyUrls(urls: SurveyUrls): void {
  const current = readConfigFile();
  fs.writeFileSync(
    CONFIG_FILE,
    JSON.stringify({ ...current, surveyUrls: urls }, null, 2),
    "utf-8"
  );
}

export function readSurveyUrls(): SurveyUrls | null {
  const cfg = readConfigFile();
  return cfg.surveyUrls ?? null;
}

export function writeOwnerLinks(links: OwnerLinks): void {
  const current = readConfigFile();
  fs.writeFileSync(
    CONFIG_FILE,
    JSON.stringify({ ...current, ownerLinks: links }, null, 2),
    "utf-8"
  );
}

export function readOwnerLinks(): OwnerLinks | null {
  const cfg = readConfigFile();
  return cfg.ownerLinks ?? null;
}

export function clearDataDir(): void {
  const current = readConfigFile();
  delete current.dataDir;
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(current, null, 2), "utf-8");
}

export function getDefaultDataDir(): string {
  return resolveDefault();
}

export function getSurveyImportsDir(): string {
  return path.join(getSessionsRoot(), "survey-imports");
}

function resolveDefault(): string {
  const env = process.env;
  if (env.DATA_DIR && env.DATA_DIR.trim()) {
    return path.resolve(__dirname, "..", env.DATA_DIR.trim());
  }
  return path.join(__dirname, "..", "sessions");
}

export function getSessionsRoot(): string {
  const cfg = readConfigFile();
  return cfg.dataDir ?? resolveDefault();
}

// Static exports kept for backwards compat — these reflect the value at
// startup only. Prefer getSessionsRoot() for any file-write paths.
export const SESSIONS_ROOT = getSessionsRoot();
export const SURVEYS_ROOT = path.join(path.dirname(SESSIONS_ROOT), "surveys");

export const config = {
  SESSIONS_ROOT,
  SURVEYS_ROOT,
  DATA_DIR: SESSIONS_ROOT,
};

export default config;
