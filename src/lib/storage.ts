import { readTextFile, writeTextFile, exists, mkdir, BaseDirectory } from '@tauri-apps/plugin-fs'
import type { AppData, Config } from '../types'
import { getWeekId, getTodayISODate } from './weekId'

const DATA_DIR = '.sidekick'
const DATA_FILE = '.sidekick/data.json'
const CONFIG_FILE = '.sidekick/config.json'
const BASE = BaseDirectory.Home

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

async function ensureDir(): Promise<void> {
  const dirExists = await exists(DATA_DIR, { baseDir: BASE })
  if (!dirExists) {
    await mkdir(DATA_DIR, { baseDir: BASE, recursive: true })
  }
}

export async function loadAppData(): Promise<AppData> {
  await ensureDir()
  const fileExists = await exists(DATA_FILE, { baseDir: BASE })
  if (!fileExists) {
    const data = defaultAppData()
    await saveAppData(data)
    return data
  }
  const raw = await readTextFile(DATA_FILE, { baseDir: BASE })
  return JSON.parse(raw) as AppData
}

export async function saveAppData(data: AppData): Promise<void> {
  await ensureDir()
  await writeTextFile(DATA_FILE, JSON.stringify(data, null, 2), { baseDir: BASE })
}

export async function loadConfig(): Promise<Config> {
  await ensureDir()
  const fileExists = await exists(CONFIG_FILE, { baseDir: BASE })
  if (!fileExists) {
    const config: Config = { anthropicApiKey: '', personalContext: '' }
    await saveConfig(config)
    return config
  }
  const raw = await readTextFile(CONFIG_FILE, { baseDir: BASE })
  return JSON.parse(raw) as Config
}

export async function saveConfig(config: Config): Promise<void> {
  await ensureDir()
  await writeTextFile(CONFIG_FILE, JSON.stringify(config, null, 2), { baseDir: BASE })
}
