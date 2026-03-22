import type { Priority } from '../types'

const styles: Record<Priority, string> = {
  high:   'bg-nord-red/15 text-nord-red',
  medium: 'bg-nord-orange/15 text-nord-orange',
  low:    'bg-nord-frost/15 text-nord-frost',
}

const labels: Record<Priority, string> = {
  high:   'High',
  medium: 'Medium',
  low:    'Low',
}

export default function PriorityDot({ priority }: { priority: Priority }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${styles[priority]}`}>
      {labels[priority]}
    </span>
  )
}
