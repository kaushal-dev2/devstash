import type { Me, Plan } from '@/types/plan'

export const MOCK_PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price_paise: 0,
    currency: 'INR',
    duration_days: null,
    item_limit: 50,
    collection_limit: 3,
  },
  {
    id: 'pro',
    name: 'Pro',
    price_paise: 100_000,
    currency: 'INR',
    duration_days: 365,
    item_limit: null,
    collection_limit: null,
  },
]

export const MOCK_ME: Me = {
  email: 'demo@devstash.io',
  plan: 'free',
  pro_until: null,
  usage: { items: { used: 12, limit: 50 }, collections: { used: 3, limit: 3 } },
}

export const MOCK_PRO_ME: Me = {
  ...MOCK_ME,
  plan: 'pro',
  pro_until: '2028-01-02T10:00:00Z',
  usage: { items: { used: 60, limit: null }, collections: { used: 5, limit: null } },
}
