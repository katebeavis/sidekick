import { useState } from 'react'
import type { Category, Priority, View } from '../types'
import { CATEGORY_LABELS, PRIORITY_LABELS } from '../types'
import { useApp } from '../store/AppContext'

interface Props {
  defaultView: View
  onDone?: () => void
}

const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[]
const PRIORITIES = Object.keys(PRIORITY_LABELS) as Priority[]

export default function AddTaskForm({ defaultView, onDone }: Props) {
  const { addTask } = useApp()
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<Category>('general')
  const [priority, setPriority] = useState<Priority>('medium')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    addTask({ title: title.trim(), category, priority, view: defaultView })
    setTitle('')
    onDone?.()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 p-4 bg-nord-polar-1 rounded-lg border border-nord-polar-3">
      <input
        autoFocus
        type="text"
        placeholder="Task title…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="bg-transparent text-sm text-zinc-200 placeholder-zinc-600 outline-none"
      />
      <div className="flex items-center gap-3 flex-wrap">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
          className="bg-nord-polar-0 text-zinc-400 text-xs rounded px-2 py-1 outline-none border border-nord-polar-3"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority)}
          className="bg-nord-polar-0 text-zinc-400 text-xs rounded px-2 py-1 outline-none border border-nord-polar-3"
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
          ))}
        </select>

        <div className="flex gap-2 ml-auto">
          <button
            type="button"
            onClick={onDone}
            className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!title.trim()}
            className="text-xs bg-nord-polar-3 hover:bg-nord-polar-2 disabled:opacity-40 text-zinc-200 px-3 py-1 rounded transition-colors"
          >
            Add
          </button>
        </div>
      </div>
    </form>
  )
}
