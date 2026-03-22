import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import type { AppData, Task, Category, Priority, View, Config } from '../types'
import { loadAppData, saveAppData, loadConfig, saveConfig, defaultAppData } from '../lib/storage'
import { getWeekId, getTodayISODate, isNewWeek, isNewDay } from '../lib/weekId'

interface AppContextValue {
  data: AppData
  config: Config
  isLoading: boolean
  needsCheckin: boolean
  weekRolledOver: boolean
  // Tasks
  addTask: (fields: { title: string; category: Category; priority: Priority; view: View }) => void
  updateTask: (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => void
  deleteTask: (id: string) => void
  completeTask: (id: string) => void
  promoteTask: (id: string, target: 'today' | 'this-week') => void
  carryOverTask: (id: string) => void
  // Focus
  setDailyFocus: (focus: string) => void
  setWeeklyFocus: (focus: string) => void
  // Check-in
  markCheckinDone: () => void
  // Last week reflection
  setReflection: (text: string) => void
  // Config
  setApiKey: (key: string) => void
  setPersonalContext: (text: string) => void
  // Week rollover
  acknowledgeRollover: () => void
  // Reload data + config from storage (used after server-side tool calls in web mode)
  reloadData: () => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null)
  const [config, setConfig] = useState<Config>({ anthropicApiKey: '', personalContext: '' })
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [weekRolledOver, setWeekRolledOver] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load on mount
  useEffect(() => {
    Promise.all([loadAppData(), loadConfig()])
      .then(([appData, cfg]) => {
        const processed = applyDayAndWeekTransitions(appData)
        setData(processed)
        setConfig({ ...cfg, personalContext: cfg.personalContext ?? '' })
        if (isNewWeek(appData.currentWeekId)) {
          setWeekRolledOver(true)
        }
      })
      .catch((err) => {
        console.error('Failed to load app data:', err)
        // Fall back to in-memory defaults so the app is usable
        setData(defaultAppData())
        setLoadError(String(err))
      })
      .finally(() => setIsLoading(false))
  }, [])

  // Debounced auto-save whenever data changes
  useEffect(() => {
    if (!data) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveAppData(data).catch((e) => console.error('Failed to save app data:', e))
    }, 500)
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [data])

  const update = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => (prev ? updater(prev) : prev))
  }, [])

  const addTask = useCallback(
    (fields: { title: string; category: Category; priority: Priority; view: View }) => {
      update((prev) => ({
        ...prev,
        tasks: [
          ...prev.tasks,
          {
            id: generateId(),
            title: fields.title,
            category: fields.category,
            priority: fields.priority,
            completed: false,
            createdAt: new Date().toISOString(),
            carriedOver: false,
            view: fields.view,
            weekId: getWeekId(),
          },
        ],
      }))
    },
    [update],
  )

  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      }))
    },
    [update],
  )

  const deleteTask = useCallback(
    (id: string) => {
      update((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }))
    },
    [update],
  )

  const completeTask = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id
            ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : undefined }
            : t,
        ),
      }))
    },
    [update],
  )

  const promoteTask = useCallback(
    (id: string, target: 'today' | 'this-week') => {
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id ? { ...t, view: target, weekId: getWeekId() } : t,
        ),
      }))
    },
    [update],
  )

  const carryOverTask = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id ? { ...t, carriedOver: true, weekId: getWeekId(), completed: false, completedAt: undefined } : t,
        ),
      }))
    },
    [update],
  )

  const setDailyFocus = useCallback(
    (focus: string) => update((prev) => ({ ...prev, dailyFocus: focus })),
    [update],
  )

  const setWeeklyFocus = useCallback(
    (focus: string) => update((prev) => ({ ...prev, weeklyFocus: focus })),
    [update],
  )

  const markCheckinDone = useCallback(() => {
    update((prev) => ({
      ...prev,
      checkinCompletedToday: true,
      lastCheckinDate: getTodayISODate(),
    }))
  }, [update])

  const setReflection = useCallback(
    (text: string) => {
      update((prev) => ({ ...prev, lastWeek: { ...prev.lastWeek, reflection: text } }))
    },
    [update],
  )

  const setApiKey = useCallback(
    (key: string) => {
      const updated = { ...config, anthropicApiKey: key }
      setConfig(updated)
      saveConfig(updated).catch((e) => console.error('Failed to save config:', e))
    },
    [config],
  )

  const setPersonalContext = useCallback(
    (text: string) => {
      const updated = { ...config, personalContext: text }
      setConfig(updated)
      saveConfig(updated).catch((e) => console.error('Failed to save config:', e))
    },
    [config],
  )

  const acknowledgeRollover = useCallback(() => {
    setWeekRolledOver(false)
    update((prev) => ({ ...prev, currentWeekId: getWeekId() }))
  }, [update])

  const reloadData = useCallback(async () => {
    const [appData, cfg] = await Promise.all([loadAppData(), loadConfig()])
    setData(applyDayAndWeekTransitions(appData))
    setConfig({ ...cfg, personalContext: cfg.personalContext ?? '' })
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-400 text-sm">
        Loading…
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full text-red-500 text-sm p-8">
        Failed to initialise: {loadError}
      </div>
    )
  }

  const needsCheckin = isNewDay(data.lastCheckinDate)

  return (
    <AppContext.Provider
      value={{
        data,
        config,
        isLoading,
        needsCheckin,
        weekRolledOver,
        addTask,
        updateTask,
        deleteTask,
        completeTask,
        promoteTask,
        carryOverTask,
        setDailyFocus,
        setWeeklyFocus,
        markCheckinDone,
        setReflection,
        setApiKey,
        setPersonalContext,
        acknowledgeRollover,
        reloadData,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

/**
 * On each app load, check if the day or week has changed and apply
 * necessary transitions to the stored data.
 */
function applyDayAndWeekTransitions(data: AppData): AppData {
  let updated = { ...data }
  const today = getTodayISODate()
  const currentWeekId = getWeekId()

  // New day — reset daily check-in flag
  if (isNewDay(data.lastActiveDate)) {
    updated = { ...updated, checkinCompletedToday: false, lastActiveDate: today }
  }

  // New week — archive completed tasks into lastWeek, clear weekly state
  if (isNewWeek(data.currentWeekId)) {
    const completedThisWeek = data.tasks.filter(
      (t) => t.completed && t.weekId === data.currentWeekId,
    )
    updated = {
      ...updated,
      lastWeek: {
        weekId: data.currentWeekId,
        completedTasks: completedThisWeek,
        reflection: undefined,
      },
      tasks: data.tasks
        // Drop completed tasks from the old week — they've been archived
        .filter((t) => !t.completed || t.weekId === currentWeekId)
        // Mark remaining incomplete tasks from the old week as carried over
        .map((t) =>
          !t.completed && t.weekId !== currentWeekId
            ? { ...t, carriedOver: true, weekId: currentWeekId }
            : t,
        ),
      weeklyFocus: '',
      dailyFocus: '',
      currentWeekId,
    }
  }

  return updated
}
