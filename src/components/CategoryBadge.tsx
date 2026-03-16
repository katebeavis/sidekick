import type { Category } from '../types'
import { CATEGORY_LABELS } from '../types'

const styles: Record<Category, string> = {
  'general':                'bg-nord-sea-green/15 text-nord-sea-green',
  'android-learning':       'bg-nord-blue/15 text-nord-blue',
  'android-leadership':     'bg-nord-purple/15 text-nord-purple',
  'making-impact-visible':  'bg-nord-green/15 text-nord-green',
}

export default function CategoryBadge({ category }: { category: Category }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${styles[category]}`}>
      {CATEGORY_LABELS[category]}
    </span>
  )
}
