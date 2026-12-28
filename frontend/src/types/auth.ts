// allauth headless (browser client) responses, as read from allauth 65.23 in step 12.

/** The signed-in user. `display` is the email: our users have no name. */
export interface SessionUser {
  id: number
  display: string
  email: string
  has_usable_password: boolean
}

/** GET session, POST login and POST signup answer 200 with this when signed in. */
export interface AuthResponse {
  status: number
  data: { user: SessionUser }
  meta: { is_authenticated: boolean }
}

export interface SignInInput {
  email: string
  password: string
}

export type SignUpInput = SignInInput

/** A step allauth lists in `data.flows`; `is_pending` marks the one it waits for. */
export interface AuthFlow {
  id: string
  is_pending?: boolean
}

/** What signing in or up led to: a session, or an email to confirm first. */
export type AuthResult = { kind: 'signed_in'; user: SessionUser } | { kind: 'verify_email' }

/** GET auth/email/verify: the key is good; this is the address it confirms. */
export interface VerifyEmailInfo {
  status: number
  data: { email: string; user: SessionUser }
  meta: { is_authenticating: boolean }
}

/** What confirming led to: signed in here, or confirmed but signed out. */
export type VerifyEmailResult = { kind: 'signed_in'; user: SessionUser } | { kind: 'sign_in' }

export interface ForgotPasswordInput {
  email: string
}

export interface ResetPasswordInput {
  key: string
  password: string
}

/** GET auth/password/reset: the key is good; this is whose password it resets. */
export interface ResetKeyInfo {
  status: number
  data: { user: SessionUser }
}

/** A sign-in provider allauth offers, from GET config. */
export interface AuthProvider {
  id: string
  name: string
  flows: string[]
}

/** GET config: only the part the GitHub button reads. */
export interface AuthConfig {
  status: number
  data: { socialaccount?: { providers: AuthProvider[] } }
}

/** Where a trip to GitHub ended, read from the session on /auth/callback. */
export type GitHubReturn =
  | { kind: 'signed_in'; user: SessionUser }
  | { kind: 'verify_email' }
  | { kind: 'provider_signup' }
  | { kind: 'signed_out' }
