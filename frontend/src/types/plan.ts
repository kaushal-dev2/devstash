export type PlanId = 'free' | 'pro'

/** A row of GET /api/billing/plans/. A null limit means unlimited. */
export interface Plan {
  id: PlanId
  name: string
  price_paise: number
  currency: string
  /** Null: the plan never ends. */
  duration_days: number | null
  item_limit: number | null
  collection_limit: number | null
}

export interface UsageCount {
  used: number
  /** Null: unlimited. */
  limit: number | null
}

export interface Usage {
  /** Files and images aren't counted. */
  items: UsageCount
  collections: UsageCount
}

/** GET /api/me/. */
export interface Me {
  email: string
  plan: PlanId
  /** Kept after it has passed; `plan` is what counts. */
  pro_until: string | null
  usage: Usage
}

/** POST /api/billing/orders/. */
export interface Order {
  provider: 'mock' | 'razorpay'
  order_id: string
  amount_paise: number
  currency: string
  /** Razorpay's public key, which opens its window. Null for the mock. */
  key_id: string | null
}

/** POST /api/billing/mock/pay/. */
export interface MockPayInput {
  order_id: string
  outcome: 'success' | 'failure'
}

/** What the mock bank answers; both null when the payment failed. */
export interface MockPayResult {
  payment_id: string | null
  signature: string | null
}

/** POST /api/billing/verify/. It answers with `Me`. */
export interface VerifyInput {
  order_id: string
  payment_id: string
  signature: string
}
