import { Button } from '@/components/ui/button'

// Temporary page for slice 1: proves Tailwind, the theme and shadcn work.
// Slice 2 replaces it with the router.
function App() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold tracking-tight">DevStash</h1>
      <p className="text-muted-foreground">
        One searchable hub for your snippets, prompts, commands, notes and links.
      </p>
      <div className="flex gap-3">
        <Button>Primary</Button>
        <Button variant="outline">Outline</Button>
      </div>
    </main>
  )
}

export default App
