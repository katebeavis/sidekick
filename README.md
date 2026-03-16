# Sidekick

A personal productivity desktop app with an AI-powered assistant. Built with Tauri, React, and Claude.

## What it does

Sidekick helps you start each day with intention. It has four main areas:

- **Today** — tasks you're working on today, a daily focus, and a progress bar
- **This Week** — weekly goals and a weekly focus theme
- **Last Week** — a record of what you completed last week
- **Parking Lot** — ideas and tasks that don't have a home yet

Each morning, a check-in panel opens automatically and Claude (via the Anthropic API) walks you through a short conversation: how you're feeling, what's carrying over, what your focus is for the day. It can add tasks and set your focus directly from the conversation.

All data is stored locally on your machine at `~/.sidekick/`. Nothing is sent anywhere except your task context to the Anthropic API during check-ins.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://www.rust-lang.org/tools/install)
- [Tauri CLI prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform (on macOS: Xcode Command Line Tools)

## Installation

```bash
git clone https://github.com/your-username/sidekick.git
cd sidekick
npm install
```

## Running in development

```bash
npm run tauri dev
```

## Building for production

```bash
npm run tauri build
```

The app bundle will be output to `src-tauri/target/release/bundle/`.

## API key setup

The morning check-in uses Claude. You'll need an [Anthropic API key](https://console.anthropic.com/).

When you first open the check-in panel you'll be prompted for your key, or you can go to the **Settings** tab at any time to add or update it. The key is saved to `~/.sidekick/config.json` and never stored in the codebase.

## Personalising the check-in

Go to the **Settings** tab and fill in the **Personal context** field. Write whatever you want Claude to know about you — your role, your team, your goals, your working style. For example:

> I'm a senior Android engineer at Acme Corp. I report to Ayan and work in a team of 6. My main goals this quarter are to grow my staff engineer influence and ship my side project. I prefer direct, practical conversations — no motivational fluff.

This is stored in `~/.sidekick/config.json` alongside your API key, so it stays on your machine and out of version control.

### Customising categories

Tasks are organised into four categories. To change them to match your own work, edit two files:

**`src/types.ts`** — update the `Category` type and `CATEGORY_LABELS`:
```ts
export type Category =
  | 'general'
  | 'your-category'
  | 'another-category'

export const CATEGORY_LABELS: Record<Category, string> = {
  'general': 'General',
  'your-category': 'Your Category',
  'another-category': 'Another Category',
}
```

**`src/components/CategoryBadge.tsx`** — update the colour mapping to match.

## Data storage

Everything is stored locally in `~/.sidekick/`:

| File | Contents |
|------|----------|
| `data.json` | Tasks, focus fields, week history |
| `config.json` | API key, personal context |

Neither file is tracked by git.
