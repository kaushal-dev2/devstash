import { createBrowserRouter, type RouteObject } from 'react-router'

import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { DashboardPage } from '@/pages/DashboardPage'
import { HomePage } from '@/pages/HomePage'
import { NotBuiltPage } from '@/pages/NotBuiltPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { SignInPage } from '@/pages/SignInPage'

// App pages that later roadmap steps build. Each step replaces its own route.
const NOT_BUILT_PATHS = [
  '/items/:type',
  '/collections',
  '/collections/:id',
  '/favorites',
  '/profile',
  '/settings',
  '/upgrade',
]

// Exported so tests can run the same routes in a memory router.
export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  { path: '/sign-in', element: <SignInPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    // Layout route: no path of its own, it wraps the signed-in pages.
    element: <DashboardLayout />,
    children: [
      { path: '/dashboard', element: <DashboardPage /> },
      ...NOT_BUILT_PATHS.map((path) => ({ path, element: <NotBuiltPage /> })),
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]

export const router = createBrowserRouter(routes)
