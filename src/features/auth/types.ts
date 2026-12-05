export type Profile = {
  userId: string
  email: string
  displayName: string | null
  hasLocalPassword?: boolean
  role: 'ADMIN' | 'USER'
  status: 'ACTIVE' | 'SUSPENDED'
  maxAgentsAllowed: number
}
