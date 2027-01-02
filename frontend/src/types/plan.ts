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
