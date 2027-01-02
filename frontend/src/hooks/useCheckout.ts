import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { ApiError, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import { toFormErrors } from '@/lib/formErrors'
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

/** What both checkout dialogs do once a payment was made: have it checked, and keep it
 * so a lost or late answer can be checked again instead of paying twice. */
export function useConfirmPayment(onConfirmed: () => void) {
  const verifyPayment = useVerifyPayment()
  const [payment, setPayment] = useState<VerifyInput | null>(null)
  // The server refused this order for good, so only a new one can work.
  const [refused, setRefused] = useState(false)
  const [message, setMessage] = useState<string>()

  function fail(error: unknown) {
    setMessage(checkoutErrorText(error))
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) setRefused(true)
  }

  async function confirm(paid: VerifyInput) {
    setPayment(paid)
    setMessage(undefined)
    try {
      await verifyPayment.mutateAsync(paid)
      toast.success('You have Pro')
      onConfirmed()
    } catch (error) {
      fail(error)
    }
  }

  return { payment, refused, message, setMessage, fail, confirm, checking: verifyPayment.isPending }
}

/** One line for any error: these requests have no form fields to show errors under. */
function checkoutErrorText(error: unknown): string | undefined {
  const { fields, general } = toFormErrors(error)
  return general ?? Object.values(fields)[0]?.[0]
}
