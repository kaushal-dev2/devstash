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
