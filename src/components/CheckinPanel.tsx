import { useState, useEffect, useRef } from 'react'
import { useApp } from '../store/AppContext'
import { callClaude, type Message } from '../lib/anthropic'
import { buildSystemPrompt } from '../lib/systemPrompt'
import { CHECKIN_TOOLS } from '../lib/checkinTools'
import type { Category, Priority } from '../types'
import { CATEGORY_LABELS, PRIORITY_LABELS } from '../types'

interface Props {
  open: boolean
  isCheckin: boolean
  onClose: () => void
}

type PanelState = 'api-key-prompt' | 'chat'

export default function CheckinPanel({ open, isCheckin, onClose }: Props) {
  const { data, config, setApiKey, markCheckinDone, setDailyFocus, setWeeklyFocus, addTask, reloadData } = useApp()

  const [panelState, setPanelState] = useState<PanelState>(
    config.anthropicApiKey ? 'chat' : 'api-key-prompt',
  )
  const [keyInput, setKeyInput] = useState('')
  const [keyError, setKeyError] = useState('')

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const [focusDraft, setFocusDraft] = useState(data.dailyFocus)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskCategory, setNewTaskCategory] = useState<Category>('general')
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>('medium')

  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const hasStarted = useRef(false)

  // Kick off the conversation the first time the panel opens in chat state
  useEffect(() => {
    if (open && panelState === 'chat' && !hasStarted.current) {
      hasStarted.current = true
      startCheckin()
    }
  }, [open, panelState])

  // Scroll to bottom on new messages
  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading, open])

  // Keep focus draft in sync if daily focus changes externally
  useEffect(() => {
    setFocusDraft(data.dailyFocus)
  }, [data.dailyFocus])

  const systemPrompt = buildSystemPrompt(data, config, isCheckin)

  async function handleToolUse(name: string, input: Record<string, unknown>): Promise<unknown> {
    if (name === 'add_task') {
      addTask({
        title: input.title as string,
        category: input.category as Category,
        priority: input.priority as Priority,
        view: input.view as 'today' | 'this-week',
      })
      return 'Task added.'
    }
    if (name === 'set_weekly_focus') {
      setWeeklyFocus(input.focus as string)
      return 'Weekly focus set.'
    }
    if (name === 'set_daily_focus') {
      const focus = input.focus as string
      setDailyFocus(focus)
      setFocusDraft(focus)
      return 'Focus set.'
    }
    return 'Unknown tool.'
  }

  async function startCheckin() {
    setIsLoading(true)
    setError('')
    try {
      const seed = isCheckin
        ? []
        : [{ role: 'user' as const, content: "I'd like to chat." }]
      const greeting = await callClaude(seed, systemPrompt, config.anthropicApiKey, CHECKIN_TOOLS, handleToolUse, reloadData)
      setMessages(isCheckin ? [{ role: 'assistant', content: greeting }] : [{ role: 'assistant', content: greeting }])
      if (isCheckin) markCheckinDone()
    } catch (e) {
      setError(String(e))
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`
  }

  function resetInputHeight() {
    if (inputRef.current) inputRef.current.style.height = 'auto'
  }

  async function sendMessage() {
    if (!input.trim() || isLoading) return
    const userMsg: Message = { role: 'user', content: input.trim() }
    const next = [...messages, userMsg]
    setMessages(next)
    setInput('')
    resetInputHeight()
    setIsLoading(true)
    setError('')
    try {
      const reply = await callClaude(next, systemPrompt, config.anthropicApiKey, CHECKIN_TOOLS, handleToolUse, reloadData)
      setMessages([...next, { role: 'assistant', content: reply }])
    } catch (e) {
      setError(String(e))
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  function handleSaveApiKey(e: React.FormEvent) {
    e.preventDefault()
    const key = keyInput.trim()
    if (!key.startsWith('sk-ant-')) {
      setKeyError("That doesn't look like an Anthropic API key (should start with sk-ant-)")
      return
    }
    setApiKey(key)
    setPanelState('chat')
  }

  function handleDone() {
    if (focusDraft.trim()) setDailyFocus(focusDraft.trim())
    markCheckinDone()
    onClose()
  }

  function handleAddTask(e: React.FormEvent) {
    e.preventDefault()
    if (!newTaskTitle.trim()) return
    addTask({
      title: newTaskTitle.trim(),
      category: newTaskCategory,
      priority: newTaskPriority,
      view: 'today',
    })
    setNewTaskTitle('')
  }

  // Always rendered — visibility controlled by `open` so state is never lost on tab switch
  return (
    <div className={`flex flex-col h-full border-l border-nord-polar-1 ${open ? '' : 'hidden'}`}>

      {panelState === 'api-key-prompt' ? (
        <div className="flex flex-col h-full px-6 py-6 justify-center">
          <div className="max-w-sm mx-auto w-full space-y-4">
            <div>
              <h3 className="text-zinc-200 font-medium mb-1">Anthropic API key</h3>
              <p className="text-sm text-zinc-300">
                The morning check-in uses Claude. Paste your API key to get started — it's saved
                locally to <code className="text-zinc-400">~/.sidekick/config.json</code>.
              </p>
            </div>
            <form onSubmit={handleSaveApiKey} className="space-y-3">
              <input
                autoFocus
                type="password"
                value={keyInput}
                onChange={(e) => { setKeyInput(e.target.value); setKeyError('') }}
                placeholder="sk-ant-…"
                className="w-full bg-nord-polar-1 border border-nord-polar-3 rounded-lg text-sm text-zinc-200 placeholder-zinc-500 px-3 py-2 outline-none focus:border-nord-polar-3 transition-colors"
              />
              {keyError && <p className="text-xs text-red-400">{keyError}</p>}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={!keyInput.trim()}
                  className="flex-1 text-sm bg-nord-polar-3 hover:bg-nord-polar-2 disabled:opacity-40 text-zinc-200 py-2 rounded-lg transition-colors"
                >
                  Save and start check-in
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-sm text-zinc-400 hover:text-zinc-200 px-3 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-nord-polar-1">
            <span className="text-xs font-medium text-nord-cyan uppercase tracking-wider">
              {isCheckin ? 'Morning check-in' : 'Chat'}
            </span>
            <button
              onClick={onClose}
              className="text-zinc-400 hover:text-zinc-200 transition-colors"
              aria-label="Close"
            >
              <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-auto px-4 py-4 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-nord-polar-2 text-zinc-200 rounded-br-sm'
                      : 'bg-nord-polar-1 text-zinc-300 rounded-bl-sm'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-nord-polar-1 rounded-2xl rounded-bl-sm px-4 py-3">
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 animate-bounce [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}

            {error && <p className="text-xs text-red-400 px-1">{error}</p>}
            <div ref={bottomRef} />
          </div>

          {/* Capture bar — always visible */}
          <div className="flex-shrink-0 border-t border-nord-polar-1 px-4 pt-3 pb-2 space-y-2">
            {/* Daily focus */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-300 flex-shrink-0">Focus:</span>
              <input
                type="text"
                value={focusDraft}
                onChange={(e) => setFocusDraft(e.target.value)}
                onBlur={() => { if (focusDraft.trim()) setDailyFocus(focusDraft.trim()) }}
                placeholder="Set today's focus…"
                className="flex-1 bg-transparent text-xs text-zinc-300 placeholder-zinc-500 outline-none"
              />
            </div>

            {/* Task capture — always visible */}
            <form onSubmit={handleAddTask} className="flex flex-col gap-1.5">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Capture a task…"
                className="w-full bg-nord-polar-1 border border-nord-polar-3 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 px-2.5 py-1.5 outline-none focus:border-nord-polar-3 transition-colors"
              />
              <div className="flex items-center gap-1.5">
                <select
                  value={newTaskCategory}
                  onChange={(e) => setNewTaskCategory(e.target.value as Category)}
                  className="flex-1 min-w-0 bg-nord-polar-1 text-zinc-400 text-xs rounded px-1.5 py-1.5 outline-none border border-nord-polar-3"
                >
                  {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
                    <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                  ))}
                </select>
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
                  className="flex-shrink-0 bg-nord-polar-1 text-zinc-400 text-xs rounded px-1.5 py-1.5 outline-none border border-nord-polar-3"
                >
                  {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => (
                    <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!newTaskTitle.trim()}
                  className="flex-shrink-0 text-xs bg-nord-polar-3 hover:bg-nord-polar-2 disabled:opacity-30 text-zinc-300 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Add
                </button>
              </div>
            </form>
          </div>

          {/* Input */}
          <div className="flex-shrink-0 border-t border-nord-polar-1 px-4 py-3 flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Reply…"
              rows={1}
              disabled={isLoading}
              className="flex-1 bg-nord-polar-1 border border-nord-polar-3 rounded-xl text-sm text-zinc-200 placeholder-zinc-500 px-3 py-2 outline-none focus:border-nord-cyan/50 resize-none transition-colors disabled:opacity-50 overflow-hidden"
            />
            <div className="flex flex-col gap-1.5 flex-shrink-0">
              <button
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
                className="w-8 h-8 flex items-center justify-center bg-nord-blue/80 hover:bg-nord-blue disabled:opacity-40 rounded-lg transition-colors"
                aria-label="Send"
              >
                <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4">
                  <path d="M8 12V4M4 8l4-4 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-300" />
                </svg>
              </button>
              <button
                onClick={handleDone}
                className="w-8 h-8 flex items-center justify-center text-zinc-500 hover:text-zinc-300 hover:bg-nord-polar-1 rounded-lg transition-colors"
                title="Done with check-in"
                aria-label="Done"
              >
                <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4">
                  <path d="M3 8l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
