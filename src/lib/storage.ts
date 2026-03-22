import type { AppData, Config } from '../types'
import { getWeekId, getTodayISODate } from './weekId'

const DATA_DIR = '.sidekick'
const DATA_FILE = '.sidekick/data.json'
const CONFIG_FILE = '.sidekick/config.json'

// Sentinel returned in web mode to indicate an API key is saved on the server
// without sending the actual key value to the client.
export const WEB_KEY_PLACEHOLDER = 'configured'

function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI__' in window
}

export function defaultAppData(): AppData {
  return {
    tasks: [],
    weeklyFocus: '',
    dailyFocus: '',
    lastWeek: {
      weekId: '',
      completedTasks: [],
    },
    checkinCompletedToday: false,
    lastCheckinDate: '',
    currentWeekId: getWeekId(),
    lastActiveDate: getTodayISODate(),
  }
}

// ── Tauri implementations (plugin-fs) ─────────────────────────────────────────

async function loadAppDataTauri(): Promise<AppData> {
  const { readTextFile, writeTextFile, exists, mkdir, BaseDirectory } = await import('@tauri-apps/plugin-fs')
  const BASE = BaseDirectory.Home
  const dirExists = await exists(DATA_DIR, { baseDir: BASE })
  if (!dirExists) await mkdir(DATA_DIR, { baseDir: BASE, recursive: true })
  const fileExists = await exists(DATA_FILE, { baseDir: BASE })
  if (!fileExists) {
    const data = defaultAppData()
    await writeTextFile(DATA_FILE, JSON.stringify(data, null, 2), { baseDir: BASE })
    return data
  }
  const raw = await readTextFile(DATA_FILE, { baseDir: BASE })
  return JSON.parse(raw) as AppData
}

async function saveAppDataTauri(data: AppData): Promise<void> {
  const { writeTextFile, exists, mkdir, BaseDirectory } = await import('@tauri-apps/plugin-fs')
  const BASE = BaseDirectory.Home
  const dirExists = await exists(DATA_DIR, { baseDir: BASE })
  if (!dirExists) await mkdir(DATA_DIR, { baseDir: BASE, recursive: true })
  await writeTextFile(DATA_FILE, JSON.stringify(data, null, 2), { baseDir: BASE })
}

async function loadConfigTauri(): Promise<Config> {
  const { readTextFile, writeTextFile, exists, mkdir, BaseDirectory } = await import('@tauri-apps/plugin-fs')
  const BASE = BaseDirectory.Home
  const dirExists = await exists(DATA_DIR, { baseDir: BASE })
  if (!dirExists) await mkdir(DATA_DIR, { baseDir: BASE, recursive: true })
  const fileExists = await exists(CONFIG_FILE, { baseDir: BASE })
  if (!fileExists) {
    const config: Config = { anthropicApiKey: '', personalContext: '' }
    await writeTextFile(CONFIG_FILE, JSON.stringify(config, null, 2), { baseDir: BASE })
    return config
  }
  const raw = await readTextFile(CONFIG_FILE, { baseDir: BASE })
  return JSON.parse(raw) as Config
}

async function saveConfigTauri(config: Config): Promise<void> {
  const { writeTextFile, exists, mkdir, BaseDirectory } = await import('@tauri-apps/plugin-fs')
  const BASE = BaseDirectory.Home
  const dirExists = await exists(DATA_DIR, { baseDir: BASE })
  if (!dirExists) await mkdir(DATA_DIR, { baseDir: BASE, recursive: true })
  await writeTextFile(CONFIG_FILE, JSON.stringify(config, null, 2), { baseDir: BASE })
}

// ── Web implementations (Express API) ─────────────────────────────────────────

async function loadAppDataWeb(): Promise<AppData> {
  const res = await fetch('/api/data')
  if (!res.ok) throw new Error(`Failed to load data: ${res.status}`)
  return res.json()
}

async function saveAppDataWeb(data: AppData): Promise<void> {
  const res = await fetch('/api/data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(`Failed to save data: ${res.status}`)
}

async function loadConfigWeb(): Promise<Config> {
  const res = await fetch('/api/config')
  if (!res.ok) throw new Error(`Failed to load config: ${res.status}`)
  const { hasApiKey, personalContext } = await res.json()
  return {
    // Never receive the real key — use a placeholder so existing "is key set?" checks work.
    anthropicApiKey: hasApiKey ? WEB_KEY_PLACEHOLDER : '',
    personalContext: personalContext ?? '',
  }
}

async function saveConfigWeb(config: Config): Promise<void> {
  const res = await fetch('/api/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  })
  if (!res.ok) throw new Error(`Failed to save config: ${res.status}`)
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function loadAppData(): Promise<AppData> {
  return isTauri() ? loadAppDataTauri() : loadAppDataWeb()
}

export async function saveAppData(data: AppData): Promise<void> {
  return isTauri() ? saveAppDataTauri(data) : saveAppDataWeb(data)
}

export async function loadConfig(): Promise<Config> {
  return isTauri() ? loadConfigTauri() : loadConfigWeb()
}

export async function saveConfig(config: Config): Promise<void> {
  return isTauri() ? saveConfigTauri(config) : saveConfigWeb(config)
}
