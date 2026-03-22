import { useApp } from '../store/AppContext'

interface Props {
  onGoToThisWeek: () => void
}

export default function WeekRolloverModal({ onGoToThisWeek }: Props) {
  const { data, acknowledgeRollover } = useApp()
  const { lastWeek } = data

  const completedCount = lastWeek.completedTasks.length
  const carriedCount = data.tasks.filter((t) => t.carriedOver).length

  function handleSetGoals() {
    acknowledgeRollover()
    onGoToThisWeek()
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
      <div className="bg-nord-polar-1 border border-nord-polar-3 rounded-2xl p-6 max-w-sm w-full space-y-4">
        <div>
          <h2 className="text-nord-cyan font-semibold text-base mb-1">New week</h2>
          <p className="text-sm text-zinc-300">
            {lastWeek.weekId || 'Last week'} is wrapped up.
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-zinc-400">
            <span>Completed last week</span>
            <span className="tabular-nums text-nord-green">{completedCount}</span>
          </div>
          {carriedCount > 0 && (
            <div className="flex justify-between text-zinc-400">
              <span>Carried into this week</span>
              <span className="tabular-nums text-nord-yellow">{carriedCount}</span>
            </div>
          )}
        </div>

        {carriedCount > 0 && (
          <p className="text-xs text-zinc-300">
            Carried-over tasks are waiting in Today. You can triage them during your morning check-in.
          </p>
        )}

        <div className="flex gap-2 pt-1">
          <button
            onClick={handleSetGoals}
            className="flex-1 text-sm bg-nord-cyan/10 hover:bg-nord-cyan/20 text-nord-cyan py-2 rounded-lg transition-colors"
          >
            Set weekly goals
          </button>
          <button
            onClick={acknowledgeRollover}
            className="text-sm text-zinc-400 hover:text-zinc-200 px-3 transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  )
}
