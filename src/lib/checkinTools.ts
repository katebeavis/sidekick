import type { ToolDefinition } from './anthropic'

export const CHECKIN_TOOLS: ToolDefinition[] = [
  {
    name: 'add_task',
    description:
      'Add a task to the user\'s list. Use this whenever the user mentions something they want to do or capture — don\'t ask for permission, just add it and confirm briefly.',
    input_schema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'The task title, written naturally',
        },
        category: {
          type: 'string',
          enum: ['general', 'android-learning', 'android-leadership', 'making-impact-visible'],
          description: 'The growth track this task belongs to. Make your best guess — you can suggest it conversationally.',
        },
        priority: {
          type: 'string',
          enum: ['high', 'medium', 'low'],
          description: 'Task priority based on context',
        },
        view: {
          type: 'string',
          enum: ['today', 'this-week'],
          description: 'Add to today\'s list or this week\'s goals',
        },
      },
      required: ['title', 'category', 'priority', 'view'],
    },
  },
  {
    name: 'set_weekly_focus',
    description:
      'Set the overall theme or focus for the week. Use this when the user expresses what kind of week they want to have.',
    input_schema: {
      type: 'object',
      properties: {
        focus: {
          type: 'string',
          description: 'A short phrase capturing the week\'s theme or intention',
        },
      },
      required: ['focus'],
    },
  },
  {
    name: 'set_daily_focus',
    description:
      'Set the user\'s daily focus — their one intention for the day. Use this once the user has landed on a clear focus during the check-in.',
    input_schema: {
      type: 'object',
      properties: {
        focus: {
          type: 'string',
          description: 'A short, clear statement of the day\'s intention',
        },
      },
      required: ['focus'],
    },
  },
]
