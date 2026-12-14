export const billingPlans = [
  { id: 'free', name: 'Free', priceInr: 0, invoiceLimit: 10, interval: 'month' },
  { id: 'starter', name: 'Starter', priceInr: 299, invoiceLimit: null, interval: 'month' },
  { id: 'business', name: 'Business', priceInr: 799, invoiceLimit: null, interval: 'month' },
]

export function getPlan(planId = 'free') {
  return billingPlans.find((plan) => plan.id === planId) || billingPlans[0]
}
