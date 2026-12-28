import { createBrowserRouter, type RouteObject } from 'react-router'

import { RequireAuth } from '@/components/auth/RequireAuth'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { AuthCallbackPage } from '@/pages/AuthCallbackPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { HomePage } from '@/pages/HomePage'
import { ItemsPage } from '@/pages/ItemsPage'
import { NotBuiltPage } from '@/pages/NotBuiltPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { SignInPage } from '@/pages/SignInPage'
import { VerifyEmailPage } from '@/pages/VerifyEmailPage'

// App pages that later roadmap steps build. Each step replaces its own route.
const NOT_BUILT_PATHS = [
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
  { path: '/verify-email/:key', element: <VerifyEmailPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/auth/callback', element: <AuthCallbackPage /> },
  { path: '/reset-password/:key', element: <ResetPasswordPage /> },
  {
    // Layout routes: no path of their own. RequireAuth sends signed-out visitors
    // to /sign-in; DashboardLayout draws the frame around the signed-in pages.
    element: <RequireAuth />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/items/:type', element: <ItemsPage /> },
          ...NOT_BUILT_PATHS.map((path) => ({ path, element: <NotBuiltPage /> })),
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]

export const router = createBrowserRouter(routes)
