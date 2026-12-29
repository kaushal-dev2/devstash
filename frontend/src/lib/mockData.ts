// Test data shaped like the API's responses. Only tests use it.
// Values follow DevStash's mock data and the dashboard screenshot.
import type { SessionUser } from '@/types/auth'
import type { DashboardCollection, SidebarCollection, SidebarCollections } from '@/types/collection'
import type { Dashboard } from '@/types/dashboard'
import type { ItemSummary } from '@/types/item'
import type { ItemType, ItemTypeSummary } from '@/types/itemType'

const DAY_MS = 24 * 60 * 60 * 1000

// Mock dates count back from now, so the dashboard shows "Today", "Yesterday"
// and so on, as real use would. DevStash's fixed 2024 dates would all look old.
function daysAgo(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString()
}

export const MOCK_SESSION_USER: SessionUser = {
  id: 1,
  display: 'demo@devstash.io',
  email: 'demo@devstash.io',
  has_usable_password: true,
}

export const MOCK_ITEM_TYPES: ItemType[] = [
  { id: 1, name: 'snippet', icon: 'Code', color: '#3b82f6', is_system: true, count: 24 },
  { id: 2, name: 'prompt', icon: 'Sparkles', color: '#8b5cf6', is_system: true, count: 18 },
  { id: 3, name: 'command', icon: 'Terminal', color: '#f97316', is_system: true, count: 15 },
  { id: 4, name: 'note', icon: 'StickyNote', color: '#fde047', is_system: true, count: 12 },
  { id: 5, name: 'file', icon: 'File', color: '#6b7280', is_system: true, count: 5 },
  { id: 6, name: 'image', icon: 'Image', color: '#ec4899', is_system: true, count: 3 },
  { id: 7, name: 'link', icon: 'Link', color: '#10b981', is_system: true, count: 8 },
]

function typeSummary(name: string): ItemTypeSummary {
  const type = MOCK_ITEM_TYPES.find((itemType) => itemType.name === name)
  if (!type) {
    throw new Error(`Unknown mock item type: ${name}`)
  }
  return { name: type.name, icon: type.icon, color: type.color }
}

// Each collection is defined once and shared by the sidebar and the dashboard.
const REACT_PATTERNS: SidebarCollection = {
  id: '6f1c2b1e-0001-4c3a-9a1e-000000000001',
  name: 'React Patterns',
  item_count: 12,
  is_favorite: true,
  dominant_color: '#3b82f6',
}
const PYTHON_SNIPPETS: SidebarCollection = {
  id: '6f1c2b1e-0002-4c3a-9a1e-000000000002',
  name: 'Python Snippets',
  item_count: 8,
  is_favorite: false,
  dominant_color: '#3b82f6',
}
const CONTEXT_FILES: SidebarCollection = {
  id: '6f1c2b1e-0003-4c3a-9a1e-000000000003',
  name: 'Context Files',
  item_count: 5,
  is_favorite: true,
  dominant_color: '#6b7280',
}
const INTERVIEW_PREP: SidebarCollection = {
  id: '6f1c2b1e-0004-4c3a-9a1e-000000000004',
  name: 'Interview Prep',
  item_count: 24,
  is_favorite: false,
  dominant_color: '#fde047',
}
const GIT_COMMANDS: SidebarCollection = {
  id: '6f1c2b1e-0005-4c3a-9a1e-000000000005',
  name: 'Git Commands',
  item_count: 15,
  is_favorite: true,
  dominant_color: '#f97316',
}
const AI_PROMPTS: SidebarCollection = {
  id: '6f1c2b1e-0006-4c3a-9a1e-000000000006',
  name: 'AI Prompts',
  item_count: 18,
  is_favorite: false,
  dominant_color: '#8b5cf6',
}

export const MOCK_SIDEBAR_COLLECTIONS: SidebarCollections = {
  favorites: [REACT_PATTERNS, CONTEXT_FILES, GIT_COMMANDS],
  recents: [PYTHON_SNIPPETS, INTERVIEW_PREP, AI_PROMPTS],
}

// In the screenshot's order. Type icons follow the screenshot too.
const DASHBOARD_COLLECTIONS: DashboardCollection[] = [
  {
    ...REACT_PATTERNS,
    description: 'Common React patterns and hooks',
    item_types: ['snippet', 'note', 'link'].map(typeSummary),
  },
  {
    ...PYTHON_SNIPPETS,
    description: 'Useful Python code snippets',
    item_types: ['snippet', 'note'].map(typeSummary),
  },
  {
    ...CONTEXT_FILES,
    description: 'AI context files for projects',
    item_types: ['file', 'note'].map(typeSummary),
  },
  {
    ...INTERVIEW_PREP,
    description: 'Resources for interview preparation',
    item_types: ['note', 'snippet', 'link', 'prompt'].map(typeSummary),
  },
  {
    ...GIT_COMMANDS,
    description: 'Commonly used git commands',
    item_types: ['command', 'note'].map(typeSummary),
  },
  {
    ...AI_PROMPTS,
    description: 'Curated prompts for coding',
    item_types: ['prompt', 'snippet', 'note'].map(typeSummary),
  },
]

interface MockItemInput {
  title: string
  type: string
  description: string
  content?: string
  url?: string
  tags: string[]
  daysOld: number
  is_favorite?: boolean
  is_pinned?: boolean
}

function mockItem(index: number, input: MockItemInput): ItemSummary {
  return {
    id: `7a2d3c4f-${String(index).padStart(4, '0')}-4b5e-8c6d-${String(index).padStart(12, '0')}`,
    title: input.title,
    description: input.description,
    content: input.content ?? '',
    url: input.url ?? '',
    is_favorite: input.is_favorite ?? false,
    is_pinned: input.is_pinned ?? false,
    item_type: typeSummary(input.type),
    tags: input.tags,
    updated_at: daysAgo(input.daysOld),
    file_name: '',
    file_size: null,
    expires_at: null,
  }
}

// DevStash's 12 mock items, newest first. The ages cover every date format.
const MOCK_ITEMS: ItemSummary[] = [
  {
    title: 'useAuth Hook',
    type: 'snippet',
    description: 'Custom authentication hook for React applications',
    content: 'const useAuth = () => {\n  // Custom auth hook implementation\n}',
    tags: ['react', 'auth', 'hooks'],
    daysOld: 0,
    is_favorite: true,
    is_pinned: true,
  },
  {
    title: 'API Error Handling Pattern',
    type: 'snippet',
    description: 'Fetch wrapper with exponential backoff retry logic',
    content: 'try {\n  // API call\n} catch (error) {\n  // Handle error\n}',
    tags: ['api', 'error-handling'],
    daysOld: 1,
    is_favorite: true,
    is_pinned: true,
  },
  {
    title: 'Code Review Prompt',
    type: 'prompt',
    description: 'Prompt for AI code reviews',
    content: 'Review this code for security and performance issues...',
    tags: ['ai', 'code-review'],
    daysOld: 2,
  },
  {
    title: 'git reset --hard HEAD~1',
    type: 'command',
    description: 'Reset to previous commit (destructive)',
    content: 'git reset --hard HEAD~1',
    tags: ['git', 'reset'],
    daysOld: 4,
  },
  {
    title: 'useLocalStorage Hook',
    type: 'snippet',
    description: 'Persistent state management with localStorage',
    content: 'const useLocalStorage = (key, initialValue) => { ... }',
    tags: ['react', 'hooks', 'storage'],
    daysOld: 6,
  },
  {
    title: 'Docker Compose Up',
    type: 'command',
    description: 'Start containers in detached mode with rebuild',
    content: 'docker-compose up -d --build',
    tags: ['docker', 'devops'],
    daysOld: 8,
    is_favorite: true,
  },
  {
    title: 'Explain Code Prompt',
    type: 'prompt',
    description: 'AI prompt for code explanations',
    content: 'Explain this code step by step, highlighting key concepts...',
    tags: ['ai', 'learning'],
    daysOld: 15,
  },
  {
    title: 'Meeting Notes Template',
    type: 'note',
    description: 'Markdown template for meeting notes',
    content: '# Meeting Notes\n\n## Date:\n## Attendees:\n## Agenda:\n## Action Items:',
    tags: ['template', 'meetings'],
    daysOld: 22,
  },
  {
    title: 'Prisma Migration Command',
    type: 'command',
    description: 'Create and apply Prisma database migration',
    content: 'npx prisma migrate dev --name migration_name',
    tags: ['prisma', 'database'],
    daysOld: 40,
  },
  {
    title: 'React Query Setup',
    type: 'snippet',
    description: 'TanStack Query client configuration',
    content: 'const queryClient = new QueryClient()',
    tags: ['react', 'data-fetching'],
    daysOld: 400,
  },
  {
    title: 'GitHub Actions Workflow',
    type: 'snippet',
    description: 'Basic CI/CD workflow template',
    content: 'name: CI\non: [push, pull_request]',
    tags: ['ci-cd', 'github'],
    daysOld: 450,
  },
  {
    title: 'Tailwind CSS Resources',
    type: 'link',
    description: 'Official Tailwind CSS documentation',
    url: 'https://tailwindcss.com/docs',
    tags: ['css', 'docs'],
    daysOld: 500,
    is_favorite: true,
  },
].map((input, index) => mockItem(index + 1, input))

const DASHBOARD_RECENT_ITEMS_LIMIT = 10

export const MOCK_DASHBOARD: Dashboard = {
  stats: {
    // Counted from the rest of the mock data, so the numbers agree with the sidebar.
    total_items: MOCK_ITEM_TYPES.reduce((sum, itemType) => sum + itemType.count, 0),
    total_collections: DASHBOARD_COLLECTIONS.length,
    favorite_items: MOCK_ITEMS.filter((item) => item.is_favorite).length,
    favorite_collections: DASHBOARD_COLLECTIONS.filter((collection) => collection.is_favorite)
      .length,
  },
  collections: DASHBOARD_COLLECTIONS,
  pinned_items: MOCK_ITEMS.filter((item) => item.is_pinned),
  // MOCK_ITEMS is already newest first.
  recent_items: MOCK_ITEMS.slice(0, DASHBOARD_RECENT_ITEMS_LIMIT),
}
