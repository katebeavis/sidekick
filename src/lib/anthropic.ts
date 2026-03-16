export interface Message {
  role: 'user' | 'assistant'
  content: string
}

export interface ToolDefinition {
  name: string
  description: string
  input_schema: {
    type: 'object'
    properties: Record<string, unknown>
    required: string[]
  }
}

// Internal API types — richer than the display Message type
type ApiContentBlock =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; tool_use_id: string; content: string }

type ApiMessage =
  | { role: 'user' | 'assistant'; content: string }
  | { role: 'user' | 'assistant'; content: ApiContentBlock[] }

interface ApiResponse {
  stop_reason: 'end_turn' | 'tool_use' | string
  content: ApiContentBlock[]
}

const MODEL = 'claude-sonnet-4-20250514'
const API_URL = 'https://api.anthropic.com/v1/messages'

export async function callClaude(
  messages: Message[],
  systemPrompt: string,
  apiKey: string,
  tools?: ToolDefinition[],
  onToolUse?: (name: string, input: Record<string, unknown>) => Promise<unknown>,
): Promise<string> {
  // Seed the conversation if empty
  let apiMessages: ApiMessage[] = messages.length === 0
    ? [{ role: 'user', content: 'Begin the morning check-in.' }]
    : messages.map((m) => ({ role: m.role, content: m.content }))

  // Loop to resolve any tool use before returning the final text
  while (true) {
    const body: Record<string, unknown> = {
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: apiMessages,
    }
    if (tools && tools.length > 0) body.tools = tools

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(`Anthropic API error ${response.status}: ${text}`)
    }

    const data = (await response.json()) as ApiResponse

    if (data.stop_reason === 'tool_use') {
      const toolUseBlocks = data.content.filter(
        (b): b is Extract<ApiContentBlock, { type: 'tool_use' }> => b.type === 'tool_use',
      )

      // Append Claude's tool-use response to history
      apiMessages = [...apiMessages, { role: 'assistant', content: data.content }]

      // Execute each tool and collect results
      const toolResults: ApiContentBlock[] = await Promise.all(
        toolUseBlocks.map(async (block) => {
          let result = 'done'
          if (onToolUse) {
            try {
              const r = await onToolUse(block.name, block.input)
              if (r != null) result = String(r)
            } catch (e) {
              result = `error: ${String(e)}`
            }
          }
          return { type: 'tool_result' as const, tool_use_id: block.id, content: result }
        }),
      )

      // Append tool results and loop
      apiMessages = [...apiMessages, { role: 'user', content: toolResults }]
      continue
    }

    // Final text response
    const textBlock = data.content.find(
      (b): b is Extract<ApiContentBlock, { type: 'text' }> => b.type === 'text',
    )
    if (!textBlock) throw new Error('No text in Claude response')
    return textBlock.text
  }
}
