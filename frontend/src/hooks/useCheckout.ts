import { useMutation, useQueryClient } from '@tanstack/react-query'

import { ApiError, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { Me, MockPayInput, MockPayResult, Order, VerifyInput } from '@/types/plan'

/** Open an order for a year of Pro. The server sets the price, so nothing is sent. */
export function useCreateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiPost<Order>('/api/billing/orders/'),
    onError: (error) => {
      // Upgraded in another tab: this page's plan is out of date.
      if (error instanceof ApiError && error.code === 'already_pro') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me })
      }
    },
  })
}

/** Simulate the bank. Only works while the server's provider is the mock. */
export function useMockPay() {
  return useMutation({
    mutationFn: (input: MockPayInput) => apiPost<MockPayResult>('/api/billing/mock/pay/', input),
  })
}

/** Have the server check a payment and grant Pro. Sending the same payment again is
 * safe. The answer is the user's new plan, which every screen then shows. */
export function useVerifyPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: VerifyInput) => apiPost<Me>('/api/billing/verify/', input),
    onSuccess: async (me) => {
      // An older answer still on its way must not put the old plan back.
      await queryClient.cancelQueries({ queryKey: queryKeys.me })
      queryClient.setQueryData(queryKeys.me, me)
    },
    // Only the answer may have been lost: ask whether Pro was granted after all.
    onError: () => void queryClient.invalidateQueries({ queryKey: queryKeys.me }),
  })
}
