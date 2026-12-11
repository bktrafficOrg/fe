import i18n from '../../../locales/i18n'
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
import { api } from '../../../services/http'
import type { Profile } from '../../auth/types'
import type {
  CurrentSubscriptions,
  Payment,
  Plan,
  Subscription,
} from '../types'
import { useList, useResource } from '../../../hooks/useApi'
import { Badge, Confirm, Empty, ErrorNote } from '../../../components/ui'
import { useAction } from '../../../utils/forms'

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
  const current = useResource<CurrentSubscriptions>(
    '/users/me/subscriptions/current',
  )
  const { active, pending } = current.data ?? {}
  const awaitingPayment =
    pending?.plan === 'PLUS' &&
    Boolean(pending.approvedAt) &&
    !pending.paymentClosedAt
  const openOrder = awaitingPayment && Boolean(pending?.paymentOrderCode)
  const paymentRedirect = new URLSearchParams(window.location.search).has(
    'orderCode',
  )

  async function reload() {
    current.reload()
    await history.reload()
    onProfile(await api<Profile>('/users/me'))
  }

  async function checkout(item: Subscription) {
    const payment = await api<Payment>(
      `/users/me/subscriptions/${item.subscriptionId}/checkout`,
      'POST',
    )
    if (payment.checkoutUrl) {
      const url = new URL(payment.checkoutUrl)
      if (url.protocol !== 'https:' || url.hostname !== 'pay.payos.vn')
        throw new Error(i18n.t('billing.the_payment_link_is_invalid'))
      window.location.assign(url.href)
    } else {
      await reload()
    }
  }

  function cancelPlan(item: Subscription) {
    return (
      <Confirm
        title={i18n.t('billing.cancel_this_subscription')}
        confirmLabel={i18n.t(
          item.status === 'ACTIVE' ? 'billing.switch_to_free' : 'billing.cancel_plan',
        )}
        danger
        disabled={action.busy}
        onConfirm={() =>
          action.run(async () => {
            const result = await api<
              Pick<CurrentSubscriptions, 'maxAgentsAllowed'> & {
                active?: Subscription
              }
            >(
              `/users/me/subscriptions/${item.subscriptionId}`,
              'DELETE',
            )
            current.replace({
              maxAgentsAllowed: result.maxAgentsAllowed,
              active: result.active ?? active ?? null,
              pending: item.status === 'PENDING' ? null : pending ?? null,
            })
            await reload()
          }, i18n.t('billing.subscription_cancelled'))
        }
      >
        {item.status === 'ACTIVE'
          ? i18n.t('billing.your_agent_quota_will_drop_to')
          : i18n.t('billing.this_pending_request_will_be_cancelled')}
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
      {paymentRedirect && (
        <Alert severity="info" className="notice">
          {t('billing.you_ve_returned_from_payos_select')}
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
      {pending && (
        <section className="panel settings-card">
          <h2>{t('billing.plan_request', { plan: pending.plan })}</h2>
          <p>
            <Badge
              status={pending.status}
              label={
                awaitingPayment
                  ? t('common.awaiting_payment')
                  : pending.paymentClosedAt
                    ? t('billing.checkout_closed')
                    : undefined
              }
            />
          </p>
          <div className="action-row compact">
            {awaitingPayment && (
              <Button
                size="small"
                variant="contained"
                disabled={action.busy}
                onClick={() => void action.run(() => checkout(pending))}
              >
                {t('billing.pay_now')}
              </Button>
            )}
            {openOrder && (
              <Button
                size="small"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api(
                      `/users/me/subscriptions/${pending.subscriptionId}/payment/sync`,
                      'POST',
                    )
                    await reload()
                  })
                }
              >
                {t('billing.sync_payment')}
              </Button>
            )}
            {!openOrder && cancelPlan(pending)}
          </div>
        </section>
      )}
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
                  : t('billing.admin_approval')}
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
            {!(plan.plan === 'FREE' && active?.plan === 'FREE') && (
              <Button
                size="small"
                variant={plan.plan === 'PLUS' ? 'contained' : 'outlined'}
                disabled={
                  profile.role === 'ADMIN' ||
                  current.loading ||
                  !current.data ||
                  Boolean(pending) ||
                  active?.plan === plan.plan ||
                  action.busy ||
                  history.loading
                }
                onClick={() =>
                  void action.run(async () => {
                    await api('/users/me/subscriptions', 'POST', {
                      plan: plan.plan,
                    })
                    await reload()
                  }, t('billing.request_submitted_for_admin_review'))
                }
              >
                {profile.role === 'ADMIN'
                  ? t('billing.available_to_users')
                  : active?.plan === plan.plan
                    ? t('common.current_plan')
                    : pending?.plan === plan.plan
                      ? t('billing.request_submitted')
                      : active
                        ? t('billing.switch_to_this_plan')
                        : t('billing.request_plan')}
              </Button>
            )}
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
                  const awaitingPayment =
                    item.status === 'PENDING' &&
                    item.plan === 'PLUS' &&
                    Boolean(item.approvedAt) &&
                    !item.paymentClosedAt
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
                            awaitingPayment
                              ? t('common.awaiting_payment')
                              : item.paymentClosedAt &&
                                  item.status === 'PENDING'
                                ? t('billing.checkout_closed')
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
