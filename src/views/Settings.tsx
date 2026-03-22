import { useState } from 'react'
import { useApp } from '../store/AppContext'
import { WEB_KEY_PLACEHOLDER } from '../lib/storage'

export default function Settings() {
  const { config, setApiKey, setPersonalContext } = useApp()

  const [apiKeyInput, setApiKeyInput] = useState('')
  const [apiKeySaved, setApiKeySaved] = useState(false)
  const [contextDraft, setContextDraft] = useState(config.personalContext)
  const [contextSaved, setContextSaved] = useState(false)

  function handleSaveApiKey(e: React.FormEvent) {
    e.preventDefault()
    const key = apiKeyInput.trim()
    if (!key) return
    setApiKey(key)
    setApiKeyInput('')
    setApiKeySaved(true)
    setTimeout(() => setApiKeySaved(false), 2000)
  }

  function handleSaveContext(e: React.FormEvent) {
    e.preventDefault()
    setPersonalContext(contextDraft)
    setContextSaved(true)
    setTimeout(() => setContextSaved(false), 2000)
  }

  return (
    <div className="h-full overflow-auto px-4 sm:px-6 py-8">
      <div className="max-w-lg space-y-10">

        {/* Personal context */}
        <section className="space-y-3">
          <div>
            <h2 className="text-sm font-medium text-zinc-200">Personal context</h2>
            <p className="text-xs text-zinc-300 mt-1">
              Describe yourself, your role, and your goals. Claude uses this during check-ins to give
              more relevant responses. Stored locally in{' '}
              <code className="text-zinc-400">~/.sidekick/config.json</code> — never in the codebase.
            </p>
          </div>
          <form onSubmit={handleSaveContext} className="space-y-2">
            <textarea
              value={contextDraft}
              onChange={(e) => { setContextDraft(e.target.value); setContextSaved(false) }}
              rows={8}
              placeholder={`e.g. I'm a senior Android engineer at Acme Corp. I report to Neil and work in a team of 6. My main goals this quarter are to grow my staff engineer influence and ship TubeSpotter. I prefer direct, practical conversations — not motivational fluff.`}
              className="w-full bg-nord-polar-1 border border-nord-polar-3 rounded-lg text-sm text-zinc-300 placeholder-zinc-500 px-3 py-2.5 outline-none focus:border-nord-polar-3 transition-colors resize-none"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="text-sm bg-nord-polar-3 hover:bg-nord-polar-2 text-zinc-200 px-4 py-1.5 rounded-lg transition-colors"
              >
                Save
              </button>
              {contextSaved && <span className="text-xs text-nord-green">Saved</span>}
            </div>
          </form>
        </section>

        {/* API key */}
        <section className="space-y-3">
          <div>
            <h2 className="text-sm font-medium text-zinc-200">Anthropic API key</h2>
            <p className="text-xs text-zinc-300 mt-1">
              {config.anthropicApiKey === WEB_KEY_PLACEHOLDER
                ? <>API key is saved on the server. Enter a new key below to replace it.</>
                : config.anthropicApiKey
                  ? <>Current key: <code className="text-zinc-400">sk-ant-…{config.anthropicApiKey.slice(-4)}</code>. Enter a new key below to replace it.</>
                  : 'No key set. The morning check-in requires an Anthropic API key.'}
            </p>
          </div>
          <form onSubmit={handleSaveApiKey} className="space-y-2">
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => { setApiKeyInput(e.target.value); setApiKeySaved(false) }}
              placeholder="sk-ant-…"
              className="w-full bg-nord-polar-1 border border-nord-polar-3 rounded-lg text-sm text-zinc-200 placeholder-zinc-500 px-3 py-2 outline-none focus:border-nord-polar-3 transition-colors"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={!apiKeyInput.trim()}
                className="text-sm bg-nord-polar-3 hover:bg-nord-polar-2 disabled:opacity-40 text-zinc-200 px-4 py-1.5 rounded-lg transition-colors"
              >
                Save
              </button>
              {apiKeySaved && <span className="text-xs text-nord-green">Saved</span>}
            </div>
          </form>
        </section>

      </div>
    </div>
  )
}
