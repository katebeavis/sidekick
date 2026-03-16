# Productivity app — Build Spec

## Overview
A personal productivity app for daily and weekly task management with a built-in Claude AI morning check-in. Built with Tauri 2.0 (desktop) with a React + TypeScript frontend. Data persists locally as a JSON file on the user's machine.

---

## Tech Stack
- **Framework:** Tauri 2.0
- **Frontend:** React + TypeScript + Vite
- **Styling:** Tailwind CSS
- **Data persistence:** Local JSON file via Tauri's filesystem plugin
- **AI integration:** Anthropic API (claude-sonnet-4-20250514) called directly from the frontend via Tauri's HTTP plugin

---

## Views

### Today
The main daily view. Contains:
- **Focus** — a single text field at the top. The user's one intention for the day. Set during morning check-in or manually edited.
- **Tasks** — a list of tasks for today. Each task has:
  - Title (text)
  - Completion checkbox
  - Priority level (High / Medium / Low)
  - Category tag (see Categories below)
  - Carried over indicator (if moved from a previous day)
- Tasks can be added manually at any time
- Completing a task checks it off and records a completion timestamp
- Tasks are never auto-rolled — the user decides each morning what carries over

### This Week
Weekly goals view. Contains:
- A list of weekly goals grouped by category
- Each goal has a title and category tag
- Goals are set manually at the start of the week
- Provides the context for the morning check-in

### Last Week
Read-only record of the previous week. Contains:
- Auto-populated from all tasks completed in the previous week
- Grouped by category
- User can add a short reflection note to the week (optional)
- Resets automatically when a new week starts

### Parking Lot
Inbox for ideas and tasks without a home yet. Contains:
- A simple list of items (title only)
- Items can be promoted to Today or This Week
- No priority or category required — this is intentionally low friction
- Badge count on the tab showing number of items

---

## Categories
Fixed set, maps to the user's growth tracks. Cannot be created in the app — changes are made by updating the config:

- **General** — day to day work that doesn't fit elsewhere
- **Android Learning** — personal Android development, TubeSpotter project
- **Android Leadership** — visibility, channels, being the go-to person
- **Making Impact Visible** — staff guild, Architecture Advisory Forum, cross-org influence, catch-ups

---

## Priority Levels
- High
- Medium
- Low

---

## Data Model

```typescript
type Category =
  | 'general'
  | 'android-learning'
  | 'android-leadership'
  | 'making-impact-visible'

type Priority = 'high' | 'medium' | 'low'

interface Task {
  id: string
  title: string
  category: Category
  priority: Priority
  completed: boolean
  completedAt?: string    // ISO timestamp
  createdAt: string       // ISO timestamp
  carriedOver: boolean
  view: 'today' | 'this-week' | 'parking-lot'
  weekId: string          // e.g. "2026-W11" — which week this task belongs to
}

interface WeekRecord {
  weekId: string
  reflection?: string
  completedTasks: Task[]
}

interface AppData {
  tasks: Task[]
  weeklyFocus: string       // This week's overall focus
  dailyFocus: string        // Today's focus/intention
  lastWeek: WeekRecord
  checkinCompletedToday: boolean
  lastCheckinDate: string   // ISO date string
}
```

---

## Morning Check-in Flow

Triggered automatically when the user opens the app and hasn't done a check-in today. Can also be triggered manually via a button.

The check-in is a conversation with Claude that has access to the user's full task state. It follows a loose structure but can dissolve into free chat at any point.

**Structured flow (loose guidance, not rigid steps):**

1. **How are you feeling?** — a few quick options (good / okay / overwhelmed) or free text
2. **Here's what didn't get done yesterday** — shows carried-over candidates, user decides what comes forward, what gets parked, what gets dropped
3. **Here's your week** — shows This Week goals as context
4. **What's your one focus today?** — sets the daily focus field
5. **Anything new to add?** — quick task capture before the day starts

At any point the user can type freely and Claude responds conversationally. If the user signals overwhelm or stress, the structure drops and it becomes a supportive conversation first.

**Claude's behaviour during check-in:**
- Has full access to current task state (passed as context in the system prompt)
- Suggests category mappings: *"this sounds like Android Leadership — does that feel right?"*
- Gently connects tasks to growth tracks without being preachy
- Keeps it light and human — not a productivity bot, more like a thoughtful colleague

**System prompt approach:**
The system prompt is constructed dynamically each session, injecting the user's current task data, weekly goals, categories, and today's date. Claude is instructed to be warm, direct, and to prioritise the user's energy over rigid structure.

---

## AI Integration — Technical

- API calls made from the frontend using Tauri's HTTP plugin to `https://api.anthropic.com/v1/messages`
- API key stored in a local config file (not hardcoded) — `~/.productivity-app/config.json`
- Conversation history maintained in React state for the duration of the check-in session
- Model: `claude-sonnet-4-20250514`
- The check-in chat panel sits alongside the Today view, not in a separate screen

---

## Design Notes
- Dark theme (matches existing aesthetic)
- Minimal — no unnecessary chrome
- Tab navigation: Today / This Week / Last Week / Parking Lot
- The check-in chat panel slides in from the right or appears as a split view on Today
- Carried over tasks have a subtle visual indicator
- Progress counter at the bottom of Today (e.g. 2/4)

---

## Future Considerations
- **Remote access on office days:** consider Tailscale to make the app accessible from anywhere without extra infrastructure
- **New categories:** added via conversation with Claude, not in-app UI
- **Week rollover:** automatic detection when a new week starts, prompting the user to set new weekly goals

---

## What Claude Code Should Build First
Suggested order to avoid getting lost:

1. Scaffold the Tauri + React + TypeScript + Tailwind project
2. Build the data layer (JSON file read/write via Tauri filesystem plugin)
3. Build the four views with static/hardcoded data to validate the UI
4. Wire up real data persistence
5. Build the morning check-in chat with Anthropic API integration
6. Polish — carried over indicators, progress counter, week rollover logic
