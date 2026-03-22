import { useState, useEffect, useRef } from 'react'
import Today from './views/Today'
import ThisWeek from './views/ThisWeek'
import LastWeek from './views/LastWeek'
import ParkingLot from './views/ParkingLot'
import Settings from './views/Settings'
import WeekRolloverModal from './components/WeekRolloverModal'
import CheckinPanel from './components/CheckinPanel'
import { useApp } from './store/AppContext'

type Tab = 'today' | 'this-week' | 'last-week' | 'parking-lot' | 'settings'

const TABS: { id: Tab; label: string; shortLabel: string }[] = [
  { id: 'today', label: 'Today', shortLabel: 'Today' },
  { id: 'this-week', label: 'This Week', shortLabel: 'Week' },
  { id: 'last-week', label: 'Last Week', shortLabel: 'Last' },
  { id: 'parking-lot', label: 'Parking Lot', shortLabel: 'Parked' },
  { id: 'settings', label: 'Settings', shortLabel: '⚙' },
]

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('today')
  const [checkinOpen, setCheckinOpen] = useState(false)
  const autoOpened = useRef(false)
  const { data, weekRolledOver, needsCheckin } = useApp()
  const parkingLotCount = data.tasks.filter((t) => t.view === 'parking-lot').length

  // Auto-open check-in once per session when needed
  useEffect(() => {
    if (needsCheckin && !autoOpened.current) {
      autoOpened.current = true
      setCheckinOpen(true)
    }
  }, [needsCheckin])

  return (
    <div className="flex flex-col h-full bg-nord-polar-2">
      {/* Tab bar */}
      <nav className="flex border-b border-nord-polar-0 bg-nord-polar-1">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative flex-1 flex items-center justify-center min-h-[44px] px-2 sm:px-4 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'text-nord-cyan border-b-2 border-nord-cyan -mb-px'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="sm:hidden">{tab.shortLabel}</span>
            <span className="hidden sm:inline">{tab.label}</span>
            {tab.id === 'parking-lot' && parkingLotCount > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 text-xs rounded-full bg-nord-orange/20 text-nord-orange">
                {parkingLotCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Content + persistent check-in panel */}
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-hidden">
          {activeTab === 'today' && <Today onOpenCheckin={() => setCheckinOpen(true)} />}
          {activeTab === 'this-week' && <ThisWeek />}
          {activeTab === 'last-week' && <LastWeek />}
          {activeTab === 'parking-lot' && <ParkingLot />}
          {activeTab === 'settings' && <Settings />}
        </main>

        {/* Always mounted so conversation state survives tab switches.
            Mobile: full-screen overlay. md+: fixed-width side panel. */}
        <div className={checkinOpen
          ? 'fixed inset-0 z-50 bg-nord-polar-0 md:relative md:inset-auto md:z-auto md:w-[420px] md:flex-shrink-0'
          : 'hidden'}>
          <CheckinPanel open={checkinOpen} isCheckin={needsCheckin} onClose={() => setCheckinOpen(false)} />
        </div>
      </div>

      {weekRolledOver && (
        <WeekRolloverModal onGoToThisWeek={() => setActiveTab('this-week')} />
      )}
    </div>
  )
}
