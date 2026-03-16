# Productivity App — Architecture & Functionality

A personal desktop productivity app for daily and weekly task management, with a Claude AI morning check-in built into the workflow.

---

## Functionality

### Four views

| View | Purpose |
|------|---------|
| **Today** | Daily task list with a one-line focus intention. Tasks have priority, category, and a carried-over indicator. Progress counter at the bottom. |
| **This Week** | Weekly goals grouped by category. Set at the start of the week, used as context during check-in. |
| **Last Week** | Read-only archive of completed tasks from the previous week, grouped by category. Includes an optional reflection note. |
| **Parking Lot** | Low-friction inbox for ideas and tasks without a home. Items can be promoted to Today or This Week. Badge count on the tab. |

### Morning check-in

Triggered automatically on the first app open of each day. A conversational AI session that runs alongside the Today view as a split panel.

**Loose flow:**
1. How are you feeling? (good / okay / overwhelmed, or free text)
2. Surface unfinished tasks from previous days — carry forward, park, or drop
3. On Mondays (or when no weekly goals exist): ask what a good week looks like and capture goals
4. Settle on one daily focus intention
5. Capture anything new before the day starts

Claude has full access to the current task state via a dynamically built system prompt. It uses tool calls to act directly: adding tasks, setting the daily focus, and setting the weekly focus — without requiring the user to use any form manually.

### Task model

Every task carries:
- **Title** — free text
- **Category** — one of four fixed growth tracks (see below)
- **Priority** — High / Medium / Low
- **View** — which list it lives in (`today`, `this-week`, `parking-lot`)
- **Week ID** — ISO week string (e.g. `2026-W11`) for rollover tracking
- **Carried over** — flag set automatically when a task survives a week boundary

### Categories (fixed)

| Key | Label | Represents |
|-----|-------|-----------|
| `general` | General | Day-to-day work |
| `android-learning` | Android Learning | Personal Android dev, TubeSpotter project |
| `android-leadership` | Android Leadership | Visibility, channels, being the go-to person |
| `making-impact-visible` | Making Impact Visible | Staff guild, AAF, cross-org influence, catch-ups |

### Week rollover

On the first app launch of a new week:
- Completed tasks from last week are archived into `lastWeek`
- Incomplete tasks are marked `carriedOver: true` and kept in Today for triage
- Weekly focus and goals are cleared
- A modal prompts the user to set new weekly goals (or jumps straight into check-in on Monday)

---

## Technology

| Layer | Technology |
|-------|-----------|
| Desktop shell | [Tauri 2.0](https://tauri.app) (Rust) |
| Frontend framework | React 18 + TypeScript |
| Build tool | Vite 6 |
| Styling | Tailwind CSS v3 |
| Data persistence | Local JSON via `@tauri-apps/plugin-fs` |
| AI | Anthropic API — `claude-sonnet-4-20250514` |
| HTTP (AI calls) | Browser `fetch` with `anthropic-dangerous-direct-browser-access` header |

### Local files

```
~/.productivity-app/
├── data.json      # All app state (tasks, focus fields, week records)
└── config.json    # API key
```

---

## Architecture

### High-level

```
┌─────────────────────────────────────────────────────┐
│                   Tauri 2.0 Shell                   │
│                                                     │
│   ┌─────────────────────────────────────────────┐   │
│   │             React Frontend (Vite)            │   │
│   │                                             │   │
│   │  ┌──────────────┐    ┌───────────────────┐  │   │
│   │  │  AppContext   │    │   CheckinPanel    │  │   │
│   │  │  (state +    │    │   (Claude chat)   │  │   │
│   │  │   actions)   │    │                   │  │   │
│   │  └──────┬───────┘    └────────┬──────────┘  │   │
│   │         │                     │             │   │
│   │  ┌──────▼───────┐    ┌────────▼──────────┐  │   │
│   │  │  storage.ts  │    │   anthropic.ts    │  │   │
│   │  │  (fs plugin) │    │  (fetch + tools)  │  │   │
│   │  └──────┬───────┘    └────────┬──────────┘  │   │
│   └─────────┼───────────────────-─┼─────────────┘   │
│             │ Tauri fs plugin      │ HTTPS           │
└─────────────┼──────────────────────┼────────────────┘
              │                      │
     ~/.productivity-app/    api.anthropic.com
        data.json
        config.json
```

### Component tree

```
main.tsx
└── AppProvider (store/AppContext.tsx)
    └── App.tsx
        ├── nav — tab bar
        ├── main
        │   ├── Today.tsx
        │   │   ├── TaskRow.tsx
        │   │   │   ├── CategoryBadge.tsx
        │   │   │   └── PriorityDot.tsx
        │   │   └── AddTaskForm.tsx
        │   ├── ThisWeek.tsx
        │   │   ├── TaskRow.tsx
        │   │   └── AddTaskForm.tsx
        │   ├── LastWeek.tsx
        │   │   └── TaskRow.tsx (readOnly)
        │   └── ParkingLot.tsx
        ├── CheckinPanel.tsx  ← always mounted, hidden when closed
        └── WeekRolloverModal.tsx  ← conditional
```

`CheckinPanel` is always present in the React tree (never unmounts) so conversation history survives tab switches. Visibility is controlled with a Tailwind `hidden` class.

### Data flow

```
┌──────────┐   read/write   ┌──────────────┐   update state   ┌──────────────┐
│ data.json │ ◄───────────► │  storage.ts  │ ◄──────────────► │  AppContext   │
└──────────┘                └──────────────┘                  └──────┬───────┘
                                                                      │
                                                              provides data +
                                                              actions via hook
                                                                      │
                                                              ┌───────▼──────┐
                                                              │  Components  │
                                                              └──────────────┘
```

State changes are debounced and auto-saved to `data.json` (500ms). On load, `applyDayAndWeekTransitions` checks the stored date/week and applies any necessary rollovers before the UI renders.

### Morning check-in — tool use loop

```
User message
     │
     ▼
callClaude(messages, systemPrompt, apiKey, tools)
     │
     ▼
POST /v1/messages ──────────────────────────────┐
     │                                          │
     ▼                                          │
stop_reason == "tool_use"?                      │
     │ yes                    no                │
     ▼                        ▼                 │
Execute tool(s)          Return text            │
  add_task()                                    │
  set_daily_focus()                             │
  set_weekly_focus()                            │
     │                                          │
     ▼                                          │
Append tool_result                              │
to messages                                     │
     │                                          │
     └──────────────────────────────────────────┘
                    (loop)
```

Tools available during check-in:

| Tool | Effect |
|------|--------|
| `add_task` | Calls `addTask()` in AppContext — task appears in Today or This Week immediately |
| `set_daily_focus` | Calls `setDailyFocus()` — updates the focus field in Today |
| `set_weekly_focus` | Calls `setWeeklyFocus()` — updates the focus field in This Week |

The system prompt is rebuilt on every API call, so Claude always sees the current task list — including tasks it just added in the same session.

### Data model

```typescript
type Category = 'general' | 'android-learning' | 'android-leadership' | 'making-impact-visible'
type Priority = 'high' | 'medium' | 'low'
type View    = 'today' | 'this-week' | 'parking-lot'

interface Task {
  id: string
  title: string
  category: Category
  priority: Priority
  completed: boolean
  completedAt?: string   // ISO timestamp
  createdAt: string      // ISO timestamp
  carriedOver: boolean
  view: View
  weekId: string         // e.g. "2026-W11"
}

interface WeekRecord {
  weekId: string
  reflection?: string
  completedTasks: Task[]
}

interface AppData {
  tasks: Task[]
  weeklyFocus: string
  dailyFocus: string
  lastWeek: WeekRecord
  checkinCompletedToday: boolean
  lastCheckinDate: string   // ISO date — source of truth for check-in gating
  currentWeekId: string     // tracks week boundary for rollover
  lastActiveDate: string    // tracks day boundary for flag resets
}

interface Config {
  anthropicApiKey: string
}
```

### Week ID and rollover logic

Week IDs follow ISO 8601 (`YYYY-Www`). On each app load, `applyDayAndWeekTransitions()` in `AppContext` compares the stored `currentWeekId` against the current week:

```
App loads
    │
    ▼
isNewDay(lastActiveDate)?
    │ yes
    ▼
Reset lastActiveDate = today
    │
    ▼
isNewWeek(currentWeekId)?
    │ yes
    ▼
Archive completed tasks ──► lastWeek record
Mark incomplete tasks as carriedOver = true
Clear weeklyFocus + dailyFocus
Update currentWeekId
Show WeekRolloverModal
```

---

## Source layout

```
productivity-app/
├── src/
│   ├── types.ts                  # All shared TypeScript types + label maps
│   ├── main.tsx                  # React entry point
│   ├── App.tsx                   # Tab shell, check-in panel mount, rollover modal
│   ├── store/
│   │   └── AppContext.tsx        # Global state, all actions, auto-save, transitions
│   ├── lib/
│   │   ├── storage.ts            # Tauri fs read/write for data.json + config.json
│   │   ├── weekId.ts             # ISO week ID calculation + day/week change detection
│   │   ├── anthropic.ts          # callClaude() with tool-use loop
│   │   ├── checkinTools.ts       # Tool definitions (add_task, set_*_focus)
│   │   └── systemPrompt.ts       # Dynamic system prompt builder
│   ├── views/
│   │   ├── Today.tsx
│   │   ├── ThisWeek.tsx
│   │   ├── LastWeek.tsx
│   │   └── ParkingLot.tsx
│   └── components/
│       ├── CheckinPanel.tsx      # AI chat panel (always mounted)
│       ├── WeekRolloverModal.tsx
│       ├── TaskRow.tsx
│       ├── AddTaskForm.tsx
│       ├── CategoryBadge.tsx
│       └── PriorityDot.tsx
├── src-tauri/
│   ├── src/
│   │   ├── main.rs               # Binary entry point
│   │   └── lib.rs                # Tauri builder, plugin registration
│   ├── capabilities/
│   │   └── default.json          # Tauri 2.0 permissions (fs scope, http)
│   ├── tauri.conf.json           # Window config, bundle settings
│   └── Cargo.toml
├── spec.md                       # Original product spec
└── ARCHITECTURE.md               # This file
```
