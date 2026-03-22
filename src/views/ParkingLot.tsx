import { useState } from 'react'
import { useApp } from '../store/AppContext'
import CategoryBadge from '../components/CategoryBadge'

export default function ParkingLot() {
  const { data, addTask, deleteTask, promoteTask } = useApp()
  const [newItem, setNewItem] = useState('')

  const items = data.tasks.filter((t) => t.view === 'parking-lot')

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!newItem.trim()) return
    addTask({ title: newItem.trim(), category: 'general', priority: 'low', view: 'parking-lot' })
    setNewItem('')
  }

  return (
    <div className="overflow-auto px-4 sm:px-6 py-6 space-y-5">

      {/* Quick-add */}
      <form onSubmit={handleAdd} className="flex items-center gap-2">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Park an idea or task…"
          className="flex-1 bg-nord-polar-1 border border-nord-polar-3 rounded-lg text-sm text-zinc-200 placeholder-zinc-500 px-3 py-2 outline-none focus:border-nord-polar-3 transition-colors"
        />
        <button
          type="submit"
          disabled={!newItem.trim()}
          className="text-sm bg-nord-polar-3 hover:bg-nord-polar-2 disabled:opacity-40 text-zinc-300 px-3 py-2 rounded-lg transition-colors"
        >
          Add
        </button>
      </form>

      {/* Items */}
      {items.length === 0 ? (
        <p className="text-sm text-zinc-400 px-1 py-2">Nothing parked.</p>
      ) : (
        <ul className="space-y-1 -mx-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="group flex items-center gap-3 px-4 py-2.5 rounded-lg hover:bg-nord-polar-1 transition-colors"
            >
              <span className="flex-1 text-sm text-zinc-300">{item.title}</span>

              {item.category !== 'general' && (
                <CategoryBadge category={item.category} />
              )}

              <div className="flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => promoteTask(item.id, 'today')}
                  className="text-xs text-zinc-400 hover:text-zinc-200 px-2 py-1 rounded hover:bg-nord-polar-3 transition-colors"
                  title="Move to Today"
                >
                  → Today
                </button>
                <button
                  onClick={() => promoteTask(item.id, 'this-week')}
                  className="text-xs text-zinc-400 hover:text-zinc-200 px-2 py-1 rounded hover:bg-nord-polar-3 transition-colors"
                  title="Move to This Week"
                >
                  → Week
                </button>
                <button
                  onClick={() => deleteTask(item.id)}
                  className="text-zinc-500 hover:text-zinc-300 transition-colors px-1"
                  aria-label="Delete"
                >
                  <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
                    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
