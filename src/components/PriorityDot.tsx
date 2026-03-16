import type { Priority } from '../types'

const styles: Record<Priority, string> = {
  high:   'bg-nord-red',
  medium: 'bg-nord-orange',
  low:    'bg-nord-frost',
}

const labels: Record<Priority, string> = {
  high:   'High',
  medium: 'Med',
  low:    'Low',
}

export default function PriorityDot({ priority }: { priority: Priority }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
      <span className={`w-1.5 h-1.5 rounded-full ${styles[priority]}`} />
      {labels[priority]}
    </span>
  )
}
