/** "React, hooks ,," → ["React", "hooks"]. The server lowercases and deduplicates. */
export function parseTags(input: string): string[] {
  return input
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)
}
