export type PlanName = 'FREE' | 'PLUS'
export type Plan = {
  plan: PlanName
  maxAgentsAllowed: number
  payment: { provider: string; amount: number; currency: string } | null
}
export type Subscription = {
  subscriptionId: string
  plan: PlanName
  status: 'PENDING' | 'ACTIVE' | 'CANCELLED' | 'EXPIRED' | 'SUPERSEDED' | 'REJECTED'
  maxAgentsAllowed: number
  requestedAt?: string
  approvedAt?: string
  paymentOrderCode?: number
  paymentClosedAt?: string
  paidAt?: string
}
export type SubscriptionRequest = {
  subscriptionId: string
  userId: string
  email: string
  plan: PlanName
  requestedAt: string
  approvedAt?: string
  openCheckout?: boolean
}
export type Payment = {
  status: Subscription['status']
  paymentStatus: string
  checkoutUrl?: string
}

export type CurrentSubscriptions = {
  maxAgentsAllowed: number
  active: Subscription | null
  pending: Subscription | null
}
