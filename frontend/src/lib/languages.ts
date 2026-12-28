// Language list adapted from DevStash by Brad Traversy, MIT License.

export interface LanguageOption {
  value: string
  label: string
}

/** Radix Select can't hold an empty value, so Plain Text uses this id in the
 * picker and is saved as an empty language. */
export const PLAIN_TEXT = 'plaintext'

export const LANGUAGES: readonly LanguageOption[] = [
  { value: PLAIN_TEXT, label: 'Plain Text' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'bash', label: 'Bash / Shell' },
  { value: 'sql', label: 'SQL' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'php', label: 'PHP' },
  { value: 'swift', label: 'Swift' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'dart', label: 'Dart' },
  { value: 'yaml', label: 'YAML' },
  { value: 'xml', label: 'XML' },
  { value: 'graphql', label: 'GraphQL' },
  { value: 'dockerfile', label: 'Dockerfile' },
  { value: 'scss', label: 'SCSS' },
  { value: 'less', label: 'Less' },
  { value: 'lua', label: 'Lua' },
  { value: 'perl', label: 'Perl' },
  { value: 'r', label: 'R' },
  { value: 'powershell', label: 'PowerShell' },
]

/** The picker's options. A language saved before the picker existed, and not in
 * the list, is added so editing the item doesn't lose it. */
export function languageOptions(current: string): readonly LanguageOption[] {
  if (!current || LANGUAGES.some((option) => option.value === current)) return LANGUAGES
  return [...LANGUAGES, { value: current, label: current }]
}

/** "typescript" → "TypeScript"; empty → "Plain Text"; unknown names as they are. */
export function languageLabel(name: string): string {
  if (!name) return 'Plain Text'
  return LANGUAGES.find((option) => option.value === name)?.label ?? name
}

const MONACO_ALIASES: Record<string, string> = {
  bash: 'shell',
  sh: 'shell',
  zsh: 'shell',
  js: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  py: 'python',
  rb: 'ruby',
  yml: 'yaml',
  md: 'markdown',
}

/** The id Monaco highlights a stored language with. Monaco shows ids it doesn't
 * know as plain text. */
export function monacoLanguage(name: string): string {
  const lower = name.trim().toLowerCase()
  if (!lower) return PLAIN_TEXT
  return MONACO_ALIASES[lower] ?? lower
}
