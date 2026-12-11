import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { formatDate, formatVnd } from '../../../utils/format'
import { api, apiResponse } from '../../../services/http'
import type { Profile } from '../../auth/types'
import type {
  CurrentSubscriptions,
  Payment,
  Plan,
  Subscription,
} from '../types'
import { useList, useResource } from '../../../hooks/useApi'
import { Badge, Confirm, Empty, ErrorNote } from '../../../components/ui'
import { message, useAction } from '../../../utils/forms'

const PAYMENT_CHECK_ATTEMPTS = 5
const PAYMENT_CHECK_INTERVAL_MS = 2_000

export function Subscriptions({
  profile,
  onProfile,
}: {
  profile: Profile
  onProfile: (profile: Profile) => void
}) {
  const { t } = useTranslation()

  const plans = useResource<{ plans: Plan[] }>('/users/subscription-plans')
  const history = useList<Subscription>(
    '/users/me/subscriptions',
    'subscriptions',
    'before',
  )
  const action = useAction()
  const checkoutLocked = useRef(false)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const current = useResource<CurrentSubscriptions>(
    '/users/me/subscriptions/current',
  )
  const { active, pending } = current.data ?? {}
  const awaitingPayment = pending?.status === 'AWAITING_PAYMENT'
  const orderCode = awaitingPayment ? pending.paymentOrderCode : undefined
  const paymentSubscriptionId = orderCode ? pending?.subscriptionId : undefined
  const returnParams = new URLSearchParams(window.location.search)
  const returnedOrder = returnParams.get('orderCode')
  const paymentReturned =
    Boolean(returnedOrder && /^\d+$/.test(returnedOrder)) &&
    returnParams.get('cancel') !== 'true' &&
    returnParams.get('status') !== 'CANCELLED'
  const returnedToCurrentOrder =
    paymentReturned && returnedOrder === String(orderCode)
  const [syncAttempt, setSyncAttempt] = useState(0)
  const [paymentCheck, setPaymentCheck] = useState<{
    orderCode: number
    attempt: number
    status: string
    error?: string
  }>()
  const check =
    paymentCheck?.orderCode === orderCode &&
    paymentCheck?.attempt === syncAttempt
      ? paymentCheck
      : undefined
  const checkingPayment = Boolean(orderCode && !check)
  const paymentProcessing = check?.status === 'PROCESSING'
  const paymentClosed = Boolean(
    pending?.paymentClosedAt || check?.status === 'CLOSED',
  )

  useEffect(() => {
    function unlockRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) {
        checkoutLocked.current = false
        setCheckoutLoading(false)
      }
    }

    window.addEventListener('pageshow', unlockRestoredPage)
    return () => window.removeEventListener('pageshow', unlockRestoredPage)
  }, [])

  useEffect(() => {
    if (!paymentReturned || active?.plan !== 'PLUS' || pending) return
    const url = new URL(window.location.href)
    for (const key of ['orderCode', 'id', 'code', 'cancel', 'status']) {
      url.searchParams.delete(key)
    }
    window.history.replaceState(window.history.state, '', url)
  }, [active?.plan, paymentReturned, pending])

  async function reload() {
    current.reload()
    await Promise.all([
      history.reload(),
      api<Profile>('/users/me').then(onProfile),
    ])
  }

  const onPaid = useEffectEvent((subscriptionId: string) => {
    if (pending?.subscriptionId === subscriptionId) {
      current.replace({
        active: { ...pending, status: 'ACTIVE' },
        pending: null,
        maxAgentsAllowed: pending.maxAgentsAllowed,
      })
    }
    void action.run(reload)
  })

  useEffect(() => {
    if (!orderCode || !paymentSubscriptionId) return
    const subscriptionId = paymentSubscriptionId
    const controller = new AbortController()
    let timer: number | undefined

    async function checkPayment(attempt: number) {
      if (!orderCode || controller.signal.aborted) return
      try {
        const { data: result } = await apiResponse<
          Pick<Payment, 'paymentStatus' | 'status'>
        >(`/users/me/subscriptions/${subscriptionId}/payment/sync`, {
          method: 'POST',
          signal: controller.signal,
          timeout: 20_000,
        })
        if (controller.signal.aborted) return

        if (result.paymentStatus === 'PAID' && result.status === 'ACTIVE') {
          setPaymentCheck({ orderCode, attempt: syncAttempt, status: 'PAID' })
          onPaid(subscriptionId)
          return
        }

        if (
          attempt < PAYMENT_CHECK_ATTEMPTS &&
          (result.paymentStatus === 'PROCESSING' ||
            (returnedToCurrentOrder && result.paymentStatus === 'PENDING'))
        ) {
          timer = window.setTimeout(
            () => void checkPayment(attempt + 1),
            PAYMENT_CHECK_INTERVAL_MS,
          )
          return
        }

        setPaymentCheck({
          orderCode,
          attempt: syncAttempt,
          status: result.paymentStatus,
        })
      } catch (error) {
        if (!controller.signal.aborted)
          setPaymentCheck({
            orderCode,
            attempt: syncAttempt,
            status: 'ERROR',
            error: message(error),
          })
      }
    }

    queueMicrotask(() => void checkPayment(1))
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [orderCode, paymentSubscriptionId, returnedToCurrentOrder, syncAttempt])

  async function checkout(item: Subscription) {
    if (checkoutLocked.current) return
    checkoutLocked.current = true
    setCheckoutLoading(true)
    let navigating = false

    try {
      const { data: payment } = await apiResponse<Payment>(
        `/users/me/subscriptions/${item.subscriptionId}/checkout`,
        {
          method: 'POST',
          headers: { 'Idempotency-Key': `checkout:${item.subscriptionId}` },
        },
      )
      if (!payment.checkoutUrl) {
        await reload()
        return
      }
      const url = new URL(payment.checkoutUrl)
      if (url.protocol !== 'https:' || url.hostname !== 'pay.payos.vn')
        throw new Error(t('billing.the_payment_link_is_invalid'))

      if (current.data?.pending?.subscriptionId === item.subscriptionId) {
        current.replace({
          ...current.data,
          pending: { ...item, paymentOrderCode: payment.orderCode },
        })
      }
      window.location.assign(url.href)
      navigating = true
    } finally {
      if (!navigating) {
        checkoutLocked.current = false
        setCheckoutLoading(false)
      }
    }
  }

  async function requestPlan(plan: Plan, snapshot: CurrentSubscriptions) {
    const requested = await api<Subscription>(
      '/users/me/subscriptions',
      'POST',
      {
        plan: plan.plan,
      },
    )
    if (
      requested.status === 'AWAITING_PAYMENT' ||
      requested.status === 'PENDING'
    ) {
      current.replace({
        ...snapshot,
        pending: { ...requested, maxAgentsAllowed: plan.maxAgentsAllowed },
      })
      current.reload()
      void history.reload()
    } else {
      await reload()
    }
  }

  function cancelPlan(item: Subscription) {
    return (
      <Confirm
        title={t('billing.cancel_this_subscription')}
        confirmLabel={t(
          item.status === 'ACTIVE'
            ? 'billing.switch_to_free'
            : 'billing.cancel_plan',
        )}
        danger
        disabled={action.busy || checkoutLoading}
        onConfirm={() =>
          action.run(async () => {
            const result = await api<
              Pick<CurrentSubscriptions, 'maxAgentsAllowed'> & {
                active?: Subscription
              }
            >(`/users/me/subscriptions/${item.subscriptionId}`, 'DELETE')
            if (item.status !== 'ACTIVE' || result.active) {
              current.replace({
                maxAgentsAllowed: result.maxAgentsAllowed,
                active: result.active ?? active ?? null,
                pending: item.status === 'ACTIVE' ? (pending ?? null) : null,
              })
            }
            await reload()
          }, t('billing.subscription_cancelled'))
        }
      >
        {item.status === 'ACTIVE'
          ? t('billing.your_agent_quota_will_drop_to')
          : t('billing.this_pending_request_will_be_cancelled')}
      </Confirm>
    )
  }

  return (
    <>
      <Stack component="header" spacing={1} sx={{ mb: 4 }}>
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ lineHeight: 1.5 }}
        >
          {t('billing.device_quota')}
        </Typography>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
          {t('billing.billing_quota')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('billing.choose_a_plan_for_the_number')}
        </Typography>
      </Stack>
      {active?.plan === 'PLUS' && paymentCheck?.status === 'PAID' && (
        <Alert severity="success" className="notice">
          {t('billing.payment_confirmed')}
        </Alert>
      )}
      <ErrorNote
        error={action.error || current.error || history.error || plans.error}
      />
      {action.success && (
        <Alert severity="success" className="notice">
          {action.success}
        </Alert>
      )}
      <Paper
        component="section"
        variant="outlined"
        aria-labelledby="current-plan-heading"
        sx={{
          p: { xs: 2, sm: 2.5 },
          mb: 2,
          bgcolor: 'var(--panel)',
          borderColor: 'var(--line)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Box>
          <Typography
            component="h2"
            variant="h6"
            id="current-plan-heading"
            sx={{ fontWeight: 700 }}
          >
            {t('common.current_plan')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {current.loading && !current.data
              ? t('billing.loading')
              : t('billing.plan_quota', {
                  plan: active?.plan ?? '—',
                  count:
                    current.data?.maxAgentsAllowed ?? profile.maxAgentsAllowed,
                })}
          </Typography>
        </Box>
        {active?.plan === 'PLUS' && cancelPlan(active)}
      </Paper>
      {plans.loading && !plans.data && (
        <p className="loading">{t('billing.loading_plans')}</p>
      )}
      <div className="plan-grid">
        {plans.data?.plans.map((plan) => (
          <article
            className={`plan-card ${plan.plan === 'PLUS' ? 'plus-card' : ''}`}
            key={plan.plan}
          >
            <div className="plan-title">
              <h2>
                {plan.plan === 'FREE'
                  ? t('billing.free_plan')
                  : t('billing.plus_plan')}
              </h2>
              {active?.plan === plan.plan && <Badge status="ACTIVE" />}
            </div>
            <strong className="plan-number">
              {plan.maxAgentsAllowed} <span>{t('billing.agents')}</span>
            </strong>
            <p>
              {plan.payment
                ? t('billing.one_time_payment_via', {
                    value1: formatVnd(plan.payment.amount),
                    value2: plan.payment.provider,
                  })
                : plan.plan === 'FREE'
                  ? t('billing.free')
                  : t('billing.checkout_unavailable')}
            </p>
            <ul className="plan-features">
              <li>
                {plan.plan === 'FREE'
                  ? t('billing.designed_for_one_edge_device')
                  : t('billing.for_teams_operating_multiple_devices')}
              </li>
              <li>{t('billing.register_routes_and_manage_road_nodes')}</li>
              <li>{t('billing.monitor_heartbeat_and_rotate_api_keys')}</li>
              <li>
                {plan.plan === 'FREE'
                  ? t('billing.free_included_on_signup')
                  : t('billing.upgrade_from_the_free_plan')}
              </li>
            </ul>
            {pending?.plan === plan.plan ? (
              <Stack spacing={1.25} sx={{ alignItems: 'flex-start' }}>
                <Badge
                  status={pending.status}
                  label={
                    checkingPayment
                      ? t('billing.checking_payment')
                      : paymentProcessing
                        ? t('billing.processing_payment')
                        : paymentClosed
                          ? t('billing.checkout_closed')
                          : awaitingPayment
                            ? t('common.awaiting_payment')
                            : undefined
                  }
                />
                {paymentReturned && !returnedToCurrentOrder && (
                  <Alert severity="warning">
                    {t('billing.different_payment_order', {
                      orderCode: returnedOrder,
                    })}
                  </Alert>
                )}
                {(check?.error || check?.status === 'MISSING') && (
                  <Alert severity="error">
                    {t('billing.payment_check_failed', { orderCode })}
                    {check.error && ` ${check.error}`}
                  </Alert>
                )}
                {returnedToCurrentOrder &&
                  !checkingPayment &&
                  !check?.error &&
                  check?.status !== 'MISSING' && (
                    <Alert severity="info">
                      {t('billing.payment_not_confirmed', { orderCode })}
                    </Alert>
                  )}
                <div className="action-row compact">
                  {awaitingPayment &&
                    !paymentReturned &&
                    !paymentProcessing && (
                      <Button
                        size="small"
                        variant="contained"
                        loading={checkoutLoading}
                        disabled={action.busy || checkingPayment}
                        onClick={() => void action.run(() => checkout(pending))}
                      >
                        {t('billing.pay_now')}
                      </Button>
                    )}
                  {paymentSubscriptionId && (
                    <Button
                      size="small"
                      loading={checkingPayment}
                      disabled={action.busy || checkoutLoading}
                      onClick={() => setSyncAttempt((attempt) => attempt + 1)}
                    >
                      {t('billing.sync_payment')}
                    </Button>
                  )}
                  {!paymentReturned &&
                    !checkingPayment &&
                    !paymentProcessing &&
                    cancelPlan(pending)}
                </div>
              </Stack>
            ) : !active || plan.plan === 'PLUS' ? (
              <Button
                size="small"
                variant={plan.plan === 'PLUS' ? 'contained' : 'outlined'}
                disabled={
                  profile.role === 'ADMIN' ||
                  (plan.plan === 'PLUS' && !plan.payment) ||
                  current.loading ||
                  !current.data ||
                  Boolean(pending) ||
                  active?.plan === plan.plan ||
                  action.busy ||
                  checkoutLoading
                }
                onClick={() => {
                  if (!current.data) return
                  const snapshot = current.data
                  void action.run(
                    () => requestPlan(plan, snapshot),
                    t(
                      plan.plan === 'PLUS'
                        ? 'billing.plus_ready_for_checkout'
                        : 'billing.request_submitted_for_admin_review',
                    ),
                  )
                }}
              >
                {profile.role === 'ADMIN'
                  ? t('billing.available_to_users')
                  : active?.plan === plan.plan
                    ? t('common.current_plan')
                    : plan.plan === 'PLUS'
                      ? t('billing.upgrade_to_plus')
                      : t('billing.request_plan')}
              </Button>
            ) : null}
          </article>
        ))}
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>{t('billing.subscription_history')}</h2>
          <Button
            size="small"
            onClick={() => void action.run(reload)}
            disabled={history.loading}
          >
            {t('common.refresh')}
          </Button>
        </div>
        {history.items.length ? (
          <div className="table-wrap">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('common.plan')}</TableCell>
                  <TableCell>{t('billing.requested_on')}</TableCell>
                  <TableCell>{t('common.status')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.items.map((item) => {
                  return (
                    <TableRow key={item.subscriptionId}>
                      <TableCell>
                        <strong>{item.plan}</strong>
                      </TableCell>
                      <TableCell>{formatDate(item.requestedAt)}</TableCell>
                      <TableCell>
                        <Badge
                          status={item.status}
                          label={
                            item.status === 'AWAITING_PAYMENT'
                              ? t(
                                  item.paymentClosedAt
                                    ? 'billing.checkout_closed'
                                    : 'common.awaiting_payment',
                                )
                              : undefined
                          }
                        />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        ) : (
          <Empty
            title={
              history.loading
                ? t('billing.loading_history')
                : t('billing.no_subscription_requests_yet')
            }
          >
            {t('billing.submitted_requests_and_previous_plans_will')}
          </Empty>
        )}
        {history.next && (
          <div className="panel-foot">
            <Button
              size="small"
              onClick={() => void history.more()}
              disabled={history.loading}
            >
              {t('billing.load_more_history')}
            </Button>
          </div>
        )}
      </section>
    </>
  )
}
