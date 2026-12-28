import { FolderOpen } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

interface AuthCardProps {
  title: string
  description: string
  footer: ReactNode
  children: ReactNode
}

// The centered card the sign-in and register pages share. DevStash puts its
// homepage navbar above it; that navbar arrives with the homepage (step 38).
export function AuthCard({ title, description, footer, children }: AuthCardProps) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-4">
      <Link to="/" className="flex items-center gap-2 text-lg font-semibold">
        <FolderOpen className="size-6" aria-hidden="true" />
        DevStash
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            <h1>{title}</h1>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
        <CardFooter className="justify-center">
          <p className="text-sm text-muted-foreground">{footer}</p>
        </CardFooter>
      </Card>
    </main>
  )
}
