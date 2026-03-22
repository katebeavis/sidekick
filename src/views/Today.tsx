import { useState } from 'react'
import { useApp } from '../store/AppContext'
import TaskRow from '../components/TaskRow'
import AddTaskForm from '../components/AddTaskForm'

interface Props {
  onOpenCheckin: () => void
}

export default function Today({ onOpenCheckin }: Props) {
  const { data, setDailyFocus, needsCheckin } = useApp()
  const [addingTask, setAddingTask] = useState(false)
  const [focusInput, setFocusInput] = useState(data.dailyFocus)

  const tasks = data.tasks.filter((t) => t.view === 'today')
  const completed = tasks.filter((t) => t.completed).length
  const incomplete = tasks.filter((t) => !t.completed)
  const completedTasks = tasks.filter((t) => t.completed)

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto px-4 sm:px-6 py-6 space-y-6">

        {/* Check-in banner / open chat */}
        {needsCheckin ? (
          <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-nord-polar-1 border border-nord-polar-3">
            <span className="text-sm text-zinc-400">Morning check-in ready</span>
            <button
              onClick={onOpenCheckin}
              className="text-xs bg-nord-salmon/15 hover:bg-nord-salmon/25 text-nord-salmon px-3 py-1.5 rounded transition-colors"
            >
              Start check-in
            </button>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              onClick={onOpenCheckin}
              className="text-xs bg-nord-orange/15 hover:bg-nord-orange/25 text-nord-orange px-3 py-1.5 rounded transition-colors"
            >
              Open chat
            </button>
          </div>
        )}

        {/* Daily focus */}
        <div>
          <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2">
            Today's focus
          </label>
          <input
            type="text"
            value={focusInput}
            onChange={(e) => setFocusInput(e.target.value)}
            onBlur={() => setDailyFocus(focusInput)}
            placeholder="What's the one thing that matters today?"
            className="w-full bg-transparent text-zinc-200 text-base placeholder-zinc-500 outline-none border-b border-nord-polar-3 focus:border-nord-polar-3 pb-2 transition-colors"
          />
        </div>

        {/* Task list */}
        <div>
          <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2">
            Tasks
          </label>

          {incomplete.length === 0 && completedTasks.length === 0 && !addingTask && (
            <p className="text-sm text-zinc-300 px-4 py-3">No tasks yet.</p>
          )}

          <div className="-mx-2">
            {incomplete.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </div>

          {completedTasks.length > 0 && (
            <div className="-mx-2 mt-2 border-t border-zinc-900 pt-2">
              {completedTasks.map((task) => (
                <TaskRow key={task.id} task={task} />
              ))}
            </div>
          )}

          {addingTask ? (
            <div className="mt-2">
              <AddTaskForm defaultView="today" onDone={() => setAddingTask(false)} />
            </div>
          ) : (
            <button
              onClick={() => setAddingTask(true)}
              className="mt-3 flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors px-4"
            >
              <span className="text-lg leading-none">+</span> Add task
            </button>
          )}
        </div>
      </div>

      {/* Progress counter */}
      {tasks.length > 0 && (
        <div className="flex-shrink-0 px-4 sm:px-6 py-3 border-t border-nord-polar-1">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-1 bg-nord-polar-1 rounded-full overflow-hidden">
              <div
                className="h-full bg-nord-green rounded-full transition-all"
                style={{ width: `${(completed / tasks.length) * 100}%` }}
              />
            </div>
            <span className="text-xs text-zinc-300 tabular-nums">
              {completed}/{tasks.length}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
