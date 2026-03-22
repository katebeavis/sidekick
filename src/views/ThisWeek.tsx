import { useState } from 'react'
import { useApp } from '../store/AppContext'
import TaskRow from '../components/TaskRow'
import AddTaskForm from '../components/AddTaskForm'
import type { Category } from '../types'
import { CATEGORY_LABELS } from '../types'

const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[]

export default function ThisWeek() {
  const { data, setWeeklyFocus } = useApp()
  const [addingTask, setAddingTask] = useState(false)
  const [focusInput, setFocusInput] = useState(data.weeklyFocus)

  const tasks = data.tasks.filter((t) => t.view === 'this-week')

  const grouped = CATEGORIES.map((cat) => ({
    category: cat,
    tasks: tasks.filter((t) => t.category === cat),
  })).filter((g) => g.tasks.length > 0)

  return (
    <div className="overflow-auto px-4 sm:px-6 py-6 space-y-6">

      {/* Weekly focus */}
      <div>
        <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2">
          This week's focus
        </label>
        <input
          type="text"
          value={focusInput}
          onChange={(e) => setFocusInput(e.target.value)}
          onBlur={() => setWeeklyFocus(focusInput)}
          placeholder="What does a good week look like?"
          className="w-full bg-transparent text-zinc-200 text-base placeholder-zinc-500 outline-none border-b border-nord-polar-3 focus:border-nord-polar-3 pb-2 transition-colors"
        />
      </div>

      {/* Goals by category */}
      <div>
        <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-3">
          Goals
        </label>

        {grouped.length === 0 && !addingTask && (
          <p className="text-sm text-zinc-300 px-4 py-3">No goals set for this week.</p>
        )}

        <div className="space-y-6 -mx-2">
          {grouped.map(({ category, tasks: catTasks }) => (
            <div key={category}>
              <p className="text-xs text-zinc-400 px-4 mb-1 font-medium">
                {CATEGORY_LABELS[category]}
              </p>
              {catTasks.map((task) => (
                <TaskRow key={task.id} task={task} />
              ))}
            </div>
          ))}
        </div>

        {addingTask ? (
          <div className="mt-3">
            <AddTaskForm defaultView="this-week" onDone={() => setAddingTask(false)} />
          </div>
        ) : (
          <button
            onClick={() => setAddingTask(true)}
            className="mt-4 flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors px-4"
          >
            <span className="text-lg leading-none">+</span> Add goal
          </button>
        )}
      </div>
    </div>
  )
}
