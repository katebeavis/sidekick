export type Category =
  | 'general'
  | 'android-learning'
  | 'android-leadership'
  | 'making-impact-visible'

export type Priority = 'high' | 'medium' | 'low'

export type View = 'today' | 'this-week' | 'parking-lot'

export interface Task {
  id: string
  title: string
  category: Category
  priority: Priority
  completed: boolean
  completedAt?: string
  createdAt: string
  carriedOver: boolean
  view: View
  weekId: string
}

export interface WeekRecord {
  weekId: string
  reflection?: string
  completedTasks: Task[]
}

export interface AppData {
  tasks: Task[]
  weeklyFocus: string
  dailyFocus: string
  lastWeek: WeekRecord
  checkinCompletedToday: boolean
  lastCheckinDate: string
  currentWeekId: string   // tracks when we last rolled over
  lastActiveDate: string  // ISO date, tracks day changes
}

export interface Config {
  anthropicApiKey: string
  personalContext: string
}

export const CATEGORY_LABELS: Record<Category, string> = {
  'general': 'General',
  'android-learning': 'Android Learning',
  'android-leadership': 'Android Leadership',
  'making-impact-visible': 'Making Impact Visible',
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}
