import express from 'express'
import { readFile, writeFile, mkdir, access } from 'fs/promises'
import { join, dirname } from 'path'
import { homedir } from 'os'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const app = express()
const PORT = process.env.PORT || 3000

const SIDEKICK_DIR = join(homedir(), '.sidekick')
const DATA_FILE = join(SIDEKICK_DIR, 'data.json')
const CONFIG_FILE = join(SIDEKICK_DIR, 'config.json')

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'
const MODEL = 'claude-sonnet-4-20250514'

app.use(express.json())

// ── Helpers ──────────────────────────────────────────────────────────────────

async function ensureDir() {
  try {
    await access(SIDEKICK_DIR)
  } catch {
    await mkdir(SIDEKICK_DIR, { recursive: true })
  }
}

async function readJSON(filePath) {
  try {
    return JSON.parse(await readFile(filePath, 'utf8'))
  } catch {
    return null
  }
}

async function writeJSON(filePath, data) {
  await ensureDir()
  await writeFile(filePath, JSON.stringify(data, null, 2), 'utf8')
}

// ISO week ID — mirrors src/lib/weekId.ts getWeekId()
function getWeekId(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

// ── Data endpoints ────────────────────────────────────────────────────────────

app.get('/api/data', async (req, res) => {
  await ensureDir()
  const data = await readJSON(DATA_FILE)
  if (!data) {
    const defaults = {
      tasks: [],
      weeklyFocus: '',
      dailyFocus: '',
      lastWeek: { weekId: '', completedTasks: [] },
      checkinCompletedToday: false,
      lastCheckinDate: '',
      currentWeekId: getWeekId(),
      lastActiveDate: new Date().toISOString().slice(0, 10),
    }
    await writeJSON(DATA_FILE, defaults)
    return res.json(defaults)
  }
  res.json(data)
})

app.post('/api/data', async (req, res) => {
  try {
    await writeJSON(DATA_FILE, req.body)
    res.json({ ok: true })
  } catch (e) {
    res.status(500).json({ error: String(e) })
  }
})

// ── Config endpoints ──────────────────────────────────────────────────────────

// Never exposes the actual key value — only confirms it exists.
app.get('/api/config', async (req, res) => {
  const config = await readJSON(CONFIG_FILE)
  res.json({
    hasApiKey: !!(config?.anthropicApiKey),
    personalContext: config?.personalContext ?? '',
  })
})

app.post('/api/config', async (req, res) => {
  try {
    const existing = (await readJSON(CONFIG_FILE)) ?? {}
    await writeJSON(CONFIG_FILE, { ...existing, ...req.body })
    res.json({ ok: true })
  } catch (e) {
    res.status(500).json({ error: String(e) })
  }
})

// ── Chat endpoint ─────────────────────────────────────────────────────────────
//
// Runs the full Anthropic tool-use loop server-side. The API key is read from
// config.json and never returned to the client. Returns { reply, dataChanged }.

app.post('/api/chat', async (req, res) => {
  const { messages, systemPrompt, tools } = req.body

  const config = await readJSON(CONFIG_FILE)
  if (!config?.anthropicApiKey) {
    return res.status(400).json({ error: 'No API key configured on server.' })
  }
  const apiKey = config.anthropicApiKey

  // Seed if empty — mirrors callClaude() in src/lib/anthropic.ts
  let apiMessages =
    messages.length === 0
      ? [{ role: 'user', content: 'Begin the morning check-in.' }]
      : messages.map((m) => ({ role: m.role, content: m.content }))

  // Execute a tool call and persist changes to data.json.
  // Handles the three tools defined in src/lib/checkinTools.ts.
  async function executeTool(name, input) {
    const data = (await readJSON(DATA_FILE)) ?? {}

    if (name === 'add_task') {
      const task = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        title: input.title,
        category: input.category,
        priority: input.priority,
        completed: false,
        createdAt: new Date().toISOString(),
        carriedOver: false,
        view: input.view,
        weekId: getWeekId(),
      }
      data.tasks = [...(data.tasks ?? []), task]
      await writeJSON(DATA_FILE, data)
      return 'Task added.'
    }

    if (name === 'set_weekly_focus') {
      data.weeklyFocus = input.focus
      await writeJSON(DATA_FILE, data)
      return 'Weekly focus set.'
    }

    if (name === 'set_daily_focus') {
      data.dailyFocus = input.focus
      await writeJSON(DATA_FILE, data)
      return 'Focus set.'
    }

    return 'Unknown tool.'
  }

  try {
    let dataChanged = false

    while (true) {
      const body = {
        model: MODEL,
        max_tokens: 1024,
        system: systemPrompt,
        messages: apiMessages,
      }
      if (tools?.length) body.tools = tools

      const response = await fetch(ANTHROPIC_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const text = await response.text()
        return res.status(502).json({ error: `Anthropic API error ${response.status}: ${text}` })
      }

      const data = await response.json()

      if (data.stop_reason === 'tool_use') {
        const toolUseBlocks = data.content.filter((b) => b.type === 'tool_use')
        apiMessages = [...apiMessages, { role: 'assistant', content: data.content }]

        const toolResults = await Promise.all(
          toolUseBlocks.map(async (block) => {
            const result = await executeTool(block.name, block.input)
            dataChanged = true
            return { type: 'tool_result', tool_use_id: block.id, content: result }
          }),
        )

        apiMessages = [...apiMessages, { role: 'user', content: toolResults }]
        continue
      }

      // Final text response
      const textBlock = data.content.find((b) => b.type === 'text')
      if (!textBlock) return res.status(502).json({ error: 'No text in Claude response' })

      return res.json({ reply: textBlock.text, dataChanged })
    }
  } catch (e) {
    res.status(500).json({ error: String(e) })
  }
})

// ── Static frontend ───────────────────────────────────────────────────────────

app.use(express.static(join(__dirname, 'dist')))

app.get('*', (_req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'))
})

// ── Start ─────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`Sidekick running on http://localhost:${PORT}`)
})
