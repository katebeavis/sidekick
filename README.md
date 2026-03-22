# Sidekick

A personal productivity app with an AI-powered assistant. Built with Tauri (desktop) and Express (web), using React and Claude.

## What it does

Sidekick helps you start each day with intention. It has four main areas:

- **Today** — tasks you're working on today, a daily focus, and a progress bar
- **This Week** — weekly goals and a weekly focus theme
- **Last Week** — a record of what you completed last week
- **Parking Lot** — ideas and tasks that don't have a home yet

Each morning, a check-in panel opens automatically and Claude walks you through a short conversation: how you're feeling, what's carrying over, what your focus is for the day. It can add tasks and set your focus directly from the conversation.

All data is stored locally on your machine at `~/.sidekick/`. The Anthropic API key never leaves the machine.

---

## Running modes

Sidekick can run in two ways:

| Mode | How | Use case |
|------|-----|----------|
| **Tauri desktop app** | `npm run tauri dev` / `npm run tauri build` | Mac desktop |
| **Web app (Express)** | `npm run server` | Browser, iPhone over Tailscale |

Both modes share the same `~/.sidekick/data.json` and `~/.sidekick/config.json` on the Mac.

---

## Tauri desktop app

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://www.rust-lang.org/tools/install)
- [Tauri CLI prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform (on macOS: Xcode Command Line Tools)

### Installation

```bash
git clone https://github.com/your-username/sidekick.git
cd sidekick
npm install
```

### Development

```bash
npm run tauri dev
```

### Production build

```bash
npm run tauri build
```

The app bundle will be output to `src-tauri/target/release/bundle/`.

---

## Web app (Express)

The Express server serves the built React frontend and proxies all Anthropic API calls server-side, so the API key is never sent to the browser.

### Architecture

```
iPhone (Safari, Tailscale IP)
    ↕
Express server (Mac mini, port 3000)
    ↕ reads/writes
~/.sidekick/data.json
~/.sidekick/config.json
    ↕ proxies
Anthropic API
```

### Development

Run the Express server and Vite dev server in separate terminals. Vite proxies `/api/*` requests to Express automatically.

```bash
# Terminal 1 — Express API server
npm run server

# Terminal 2 — Vite dev server (proxies /api/* to Express)
npm run dev
```

Then open `http://localhost:1420` in a browser.

### Production

Build the React frontend, then start the Express server which serves both the API and the built static files.

```bash
npm run build
npm run server
```

The app will be available at `http://localhost:3000`.

### Running persistently with pm2

To keep the web app running on your Mac and accessible over Tailscale:

```bash
npm install -g pm2
npm run build
pm2 start server.js --name sidekick
pm2 startup    # follow the printed command to enable restart on reboot
pm2 save
```

The app will then be available at `http://<tailscale-ip>:3000` from any device on your Tailscale network.

---

## API key setup

The morning check-in uses Claude. You'll need an [Anthropic API key](https://console.anthropic.com/).

When you first open the check-in panel you'll be prompted for your key, or you can go to the **Settings** tab at any time to add or update it.

- **Desktop (Tauri):** key is saved to `~/.sidekick/config.json` and used directly from the app
- **Web:** key is saved to `~/.sidekick/config.json` on the server; it is never sent back to the browser

## Personalising the check-in

Go to the **Settings** tab and fill in the **Personal context** field. Write whatever you want Claude to know about you — your role, your team, your goals, your working style. For example:

> I'm a senior Android engineer at Acme Corp. I report to Ayan and work in a team of 6. My main goals this quarter are to grow my staff engineer influence and ship my side project. I prefer direct, practical conversations — no motivational fluff.

This is stored in `~/.sidekick/config.json` alongside your API key.

## Customising categories

Tasks are organised into four categories. To change them, edit two files:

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

---

## Data storage

Everything is stored locally in `~/.sidekick/`:

| File | Contents |
|------|----------|
| `data.json` | Tasks, focus fields, week history |
| `config.json` | API key, personal context |

Neither file is tracked by git.
