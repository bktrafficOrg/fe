export type QuotaOrder = {
  orderId: string
  orderCode: number
  quantity: number
  unitPrice: number
  totalAmount: number
  status: 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED' | 'EXPIRED'
  checkoutUrl: string | null
  createdAt: string
}

export type Quota = {
  agentQuota: number
  usedAgents: number
  availableSlots: number
  ordersHistory: QuotaOrder[]
  nextCursor: string | null
  unitPrice: number
  maxQuantity: number
  checkoutEnabled: boolean
}
