export const billingPlans = [
  { id: 'free', name: 'Free', priceInr: 0, invoiceLimit: 10, razorpayPlanId: null },
  { id: 'starter', name: 'Starter', priceInr: 299, invoiceLimit: null, razorpayPlanId: import.meta.env.VITE_RAZORPAY_STARTER_PLAN_ID || null },
  { id: 'business', name: 'Business', priceInr: 799, invoiceLimit: null, razorpayPlanId: import.meta.env.VITE_RAZORPAY_BUSINESS_PLAN_ID || null },
]

export function getPlan(planId = 'free') {
  return billingPlans.find((plan) => plan.id === planId) || billingPlans[0]
}
