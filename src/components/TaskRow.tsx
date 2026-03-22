import type { Task } from '../types'
import CategoryBadge from './CategoryBadge'
import PriorityDot from './PriorityDot'
import { useApp } from '../store/AppContext'

interface Props {
  task: Task
  readOnly?: boolean
}

export default function TaskRow({ task, readOnly = false }: Props) {
  const { completeTask, deleteTask } = useApp()

  return (
    <div
      className={`group flex items-start gap-3 px-4 py-3 rounded-lg transition-colors ${
        task.completed ? 'opacity-50' : 'hover:bg-nord-polar-1'
      } ${task.carriedOver && !task.completed ? 'border-l-2 border-nord-yellow/50' : 'border-l-2 border-transparent'}`}
    >
      {!readOnly && (
        <button
          onClick={() => completeTask(task.id)}
          className={`mt-0.5 flex-shrink-0 w-4 h-4 rounded border transition-colors ${
            task.completed
              ? 'bg-nord-polar-3 border-nord-polar-3'
              : 'border-nord-polar-3 hover:border-zinc-400'
          }`}
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
        >
          {task.completed && (
            <svg viewBox="0 0 12 12" fill="none" className="w-full h-full p-0.5">
              <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-300" />
            </svg>
          )}
        </button>
      )}

      <div className="flex-1 min-w-0">
        <span className={`text-sm ${task.completed ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
          {task.title}
        </span>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <PriorityDot priority={task.priority} />
          <CategoryBadge category={task.category} />
          {task.carriedOver && (
            <span className="text-xs text-zinc-400 italic">carried over</span>
          )}
        </div>
      </div>

      {!readOnly && (
        <button
          onClick={() => deleteTask(task.id)}
          className="sm:opacity-0 sm:group-hover:opacity-100 flex-shrink-0 text-zinc-500 hover:text-zinc-300 transition-opacity"
          aria-label="Delete task"
        >
          <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  )
}
