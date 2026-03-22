import { useState } from 'react'
import { useApp } from '../store/AppContext'
import TaskRow from '../components/TaskRow'
import type { Category } from '../types'
import { CATEGORY_LABELS } from '../types'

const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[]

export default function LastWeek() {
  const { data, setReflection } = useApp()
  const [reflectionInput, setReflectionInput] = useState(data.lastWeek.reflection ?? '')

  const { weekId, completedTasks } = data.lastWeek

  const grouped = CATEGORIES.map((cat) => ({
    category: cat,
    tasks: completedTasks.filter((t) => t.category === cat),
  })).filter((g) => g.tasks.length > 0)

  return (
    <div className="overflow-auto px-4 sm:px-6 py-6 space-y-6">

      <div className="flex items-baseline gap-3">
        <h2 className="text-base font-semibold text-zinc-300">Last Week</h2>
        {weekId && (
          <span className="text-xs text-zinc-300">{weekId}</span>
        )}
      </div>

      {/* Completed tasks by category */}
      {grouped.length === 0 ? (
        <p className="text-sm text-zinc-300 px-4 py-3">No completed tasks recorded for last week.</p>
      ) : (
        <div className="space-y-6 -mx-2">
          {grouped.map(({ category, tasks }) => (
            <div key={category}>
              <p className="text-xs text-zinc-400 px-4 mb-1 font-medium">
                {CATEGORY_LABELS[category]}
              </p>
              {tasks.map((task) => (
                <TaskRow key={task.id} task={task} readOnly />
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Reflection */}
      <div>
        <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2">
          Reflection
        </label>
        <textarea
          value={reflectionInput}
          onChange={(e) => setReflectionInput(e.target.value)}
          onBlur={() => setReflection(reflectionInput)}
          placeholder="How did the week go?"
          rows={4}
          className="w-full bg-nord-polar-1 border border-nord-polar-3 rounded-lg text-sm text-zinc-300 placeholder-zinc-500 p-3 outline-none focus:border-nord-polar-3 resize-none transition-colors"
        />
      </div>
    </div>
  )
}
