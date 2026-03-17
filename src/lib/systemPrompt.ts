import type { AppData, Config } from '../types'
import { CATEGORY_LABELS } from '../types'

export function buildSystemPrompt(data: AppData, config: Config, isCheckin = true): string {
  const today = new Date()
  const dateStr = today.toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  const isMonday = today.getDay() === 1
  const noWeeklyGoals = data.tasks.filter((t) => t.view === 'this-week').length === 0

  const todayTasks = data.tasks.filter((t) => t.view === 'today' && !t.completed)
  const weekGoals = data.tasks.filter((t) => t.view === 'this-week')
  const parkingLot = data.tasks.filter((t) => t.view === 'parking-lot')

  // Tasks that exist but aren't from the current week — carry-over candidates
  const carriedCandidates = todayTasks.filter((t) => t.carriedOver)

  const formatTask = (t: { title: string; priority: string; category: string; carriedOver?: boolean }) =>
    `- ${t.title} [${CATEGORY_LABELS[t.category as keyof typeof CATEGORY_LABELS] ?? t.category}, ${t.priority} priority${t.carriedOver ? ', carried over' : ''}]`

  const sections = [
    `Today is ${dateStr}.`,
    '',
  ]

  if (config.personalContext.trim()) {
    sections.push(config.personalContext.trim(), '')
  }

  sections.push(
    `This week's focus: ${data.weeklyFocus || '(not set)'}`,
    `Today's focus so far: ${data.dailyFocus || '(not set yet)'}`,
    '',
  )

  if (weekGoals.length > 0) {
    sections.push('This week\'s goals:')
    weekGoals.forEach((t) => sections.push(formatTask(t)))
    sections.push('')
  } else {
    sections.push('This week\'s goals: none set yet.')
    sections.push('')
  }

  if (todayTasks.length > 0) {
    sections.push("Today's tasks (incomplete):")
    todayTasks.forEach((t) => sections.push(formatTask(t)))
    sections.push('')
  }

  if (carriedCandidates.length > 0) {
    sections.push('Tasks carried over from previous days:')
    carriedCandidates.forEach((t) => sections.push(formatTask(t)))
    sections.push('')
  }

  if (parkingLot.length > 0) {
    sections.push('Parking lot (ideas without a home yet):')
    parkingLot.forEach((t) => sections.push(`- ${t.title}`))
    sections.push('')
  }

  const weeklyGoalStep = (isMonday || noWeeklyGoals)
    ? `3. It's ${isMonday ? 'Monday — the start of the week' : 'the start of a fresh week'}. Ask what they want to have achieved by Friday. Keep it open: "What would make this a good week for you?" Capture each goal with add_task (view: this-week). Also ask if there's an overall theme or focus for the week and set it with set_weekly_focus.`
    : `3. Use the weekly goals as context — gently connect today's work to the bigger picture without being preachy.`

  if (isCheckin) {
    sections.push(
      `Your role in this morning check-in:`,
      `1. Start warm — ask how they're feeling. Offer a couple of quick options (good / okay / overwhelmed) but free text is fine too.`,
      `2. Surface any unfinished or carried-over tasks. Help the user decide what comes forward today, what gets parked, what gets dropped.`,
      weeklyGoalStep,
      `4. Help them land on one clear daily focus (a single sentence intention for the day).`,
      `5. Ask if there's anything new to capture before the day starts.`,
    )
  } else {
    sections.push(
      `The morning check-in is already done for today. The user has opened a chat to talk through something on their mind.`,
      `Open with a single short question: "What's on your mind?"`,
      `Follow their lead from there — this could be anything: thinking out loud, working through a problem, capturing something new.`,
    )
  }

  sections.push(
    ``,
    `Important behaviour:`,
    `- Be warm and direct — like a thoughtful colleague, not a productivity bot.`,
    `- If the user signals overwhelm or stress, drop the structure entirely. Just listen and support first.`,
    `- When a task sounds like it fits a specific growth track, gently suggest it: "that sounds like Android Leadership — does that feel right?"`,
    `- Keep responses concise. This is a chat, not an essay.`,
    `- Never lecture about productivity. The user knows what they're doing.`,
    `- The structure is a loose guide, not a rigid script. Follow the conversation.`,
    `- When the user mentions a task or something to capture, use the add_task tool immediately — don't ask for permission. Pick the most sensible category and confirm it briefly afterwards ("Added that as Android Leadership — sound right?").`,
    `- When the user settles on a daily focus, use the set_daily_focus tool to set it.`,
  )

  return sections.join('\n')
}
