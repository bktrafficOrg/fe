import { useEffect, useEffectEvent, useRef, useState } from 'react'
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined'
import DevicesOtherOutlined from '@mui/icons-material/DevicesOtherOutlined'
import AddCircleOutlineOutlined from '@mui/icons-material/AddCircleOutlineOutlined'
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
  TextField,
  Typography,
} from '@mui/material'
import { Badge, Confirm, Empty, ErrorNote } from '../../../components/ui'
import { ConsoleStat } from '../../../components/ConsoleStat'
import { useResource } from '../../../hooks/useApi'
import { api, apiResponse, cursor } from '../../../services/http'
import { formatDate, formatVnd } from '../../../utils/format'
import { useAction } from '../../../utils/forms'
import type { Profile } from '../../auth/types'
import type { Quota, QuotaOrder } from '../types'

const quickQuantities = [1, 3, 5, 10]
const paymentTimeout = 30_000

function clearReturnParams() {
  const url = new URL(window.location.href)
  for (const key of ['orderCode', 'id', 'code', 'cancel', 'status']) {
    url.searchParams.delete(key)
  }
  window.history.replaceState(window.history.state, '', url)
}

export function AgentQuotaPage({
  onProfile,
}: {
  onProfile: (profile: Profile) => void
}) {
  const { t } = useTranslation()
  const [rawQuantity, setQuantity] = useState('1')
  const [pages, setPages] = useState<string[]>([])
  const quota = useResource<Quota>(
    cursor('/billing/quota', pages.at(-1), 'before'),
  )
  const { data } = quota
  const action = useAction()
  const [notice, setNotice] = useState<{
    order: QuotaOrder
    checkoutClosed?: boolean
  }>()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const handledReturn = useRef<string>(undefined)
  const busy = action.busy || isSubmitting
  const quantity = Number(rawQuantity)
  const validQuantity =
    /^\d+$/.test(rawQuantity) &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= (data?.maxQuantity ?? 50)

  function openCheckout(checkoutUrl: string) {
    const url = new URL(checkoutUrl)
    if (url.origin !== 'https://pay.payos.vn' || url.username || url.password) {
      throw new Error(t('billing.the_payment_link_is_invalid'))
    }
    window.location.assign(url.href)
  }

  async function reload() {
    quota.reload()
    onProfile(await api<Profile>('/users/me'))
  }

  async function requestOrder(
    orderCode: string | number,
    intent: 'sync' | 'cancel',
    signal?: AbortSignal,
  ) {
    const { data: order } = await apiResponse<QuotaOrder>(
      `/billing/orders/${orderCode}/${intent}`,
      { method: 'POST', timeout: paymentTimeout, signal },
    )
    return order
  }

  async function updateOrder(
    orderCode: string | number,
    intent: 'sync' | 'cancel',
  ) {
    setNotice(undefined)
    setNotice({ order: await requestOrder(orderCode, intent) })
    await reload()
  }

  const syncReturn = useEffectEvent(
    (orderCode: string, cancelled: boolean, signal: AbortSignal) => {
      if (handledReturn.current === orderCode) return
      handledReturn.current = orderCode
      void action.run(async () => {
        try {
          const order = await requestOrder(orderCode, 'sync', signal)
          if (signal.aborted) return
          setNotice({ order, checkoutClosed: cancelled })
          await reload()
        } catch (error) {
          if (!signal.aborted) throw error
        } finally {
          if (!signal.aborted) clearReturnParams()
        }
      })
    },
  )

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const orderCode = params.get('orderCode')
    if (!orderCode || !/^\d+$/.test(orderCode)) return
    const controller = new AbortController()
    const cancelled =
      params.get('cancel') === 'true' || params.get('status') === 'CANCELLED'
    const timer = window.setTimeout(
      () => syncReturn(orderCode, cancelled, controller.signal),
      0,
    )
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [])

  const refreshRestoredPage = useEffectEvent(() => {
    setIsSubmitting(false)
    void action.run(reload)
  })

  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) refreshRestoredPage()
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])

  function purchase() {
    if (isSubmitting || !validQuantity || !data?.checkoutEnabled) return
    void action.run(async () => {
      setIsSubmitting(true)
      setNotice(undefined)
      try {
        const { data: order } = await apiResponse<QuotaOrder>(
          '/billing/orders',
          {
            method: 'POST',
            data: { quantity },
            timeout: paymentTimeout,
          },
        )
        if (order.status !== 'PENDING_PAYMENT' || !order.checkoutUrl)
          throw new Error(t('billing.the_payment_link_is_invalid'))
        openCheckout(order.checkoutUrl)
      } catch (error) {
        setIsSubmitting(false)
        if (pages.length) setPages([])
        else quota.reload()
        throw error
      }
    })
  }

  return (
    <Stack spacing={2}>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
        {t('billing.billing_quota')}
      </Typography>
      <ErrorNote error={action.error || quota.error} />
      {notice && (
        <Alert severity={notice.order.status === 'PAID' ? 'success' : 'info'}>
          {t(
            notice.order.status === 'PAID'
              ? 'billing.slots_added'
              : notice.checkoutClosed &&
                  notice.order.status === 'PENDING_PAYMENT'
                ? 'billing.checkout_closed'
                : `billing.order_${notice.order.status}`,
            { count: notice.order.quantity },
          )}
        </Alert>
      )}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
          gap: 1,
        }}
      >
        <ConsoleStat
          icon={<Inventory2Outlined />}
          label={t('billing.total_quota')}
          value={data?.agentQuota ?? '—'}
        />
        <ConsoleStat
          icon={<DevicesOtherOutlined />}
          label={t('billing.used_slots')}
          value={data?.usedAgents ?? '—'}
        />
        <ConsoleStat
          icon={<AddCircleOutlineOutlined />}
          label={t('billing.available_slots')}
          value={data?.availableSlots ?? '—'}
        />
      </Box>
      <Paper
        component="section"
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3 } }}
      >
        <Stack
          component="form"
          spacing={2}
          sx={{ alignItems: 'flex-start' }}
          onSubmit={(event) => {
            event.preventDefault()
            purchase()
          }}
        >
          {data && !data.checkoutEnabled && (
            <Alert severity="info">{t('billing.checkout_unavailable')}</Alert>
          )}
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
            {quickQuantities.map((count) => (
              <Button
                key={count}
                variant={quantity === count ? 'contained' : 'outlined'}
                aria-pressed={quantity === count}
                disabled={
                  busy || !data?.checkoutEnabled || count > data.maxQuantity
                }
                onClick={() => setQuantity(String(count))}
              >
                {t('billing.slot_count', { count })}
              </Button>
            ))}
          </Stack>
          <TextField
            label={t('billing.quantity')}
            type="number"
            size="small"
            value={rawQuantity}
            disabled={busy || !data?.checkoutEnabled}
            error={!validQuantity}
            helperText={
              !validQuantity
                ? t('billing.quantity_range', { max: data?.maxQuantity ?? 50 })
                : undefined
            }
            slotProps={{
              htmlInput: {
                min: 1,
                max: data?.maxQuantity ?? 50,
                step: 1,
                required: true,
              },
            }}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <Box>
            <Typography variant="body2" color="text.secondary">
              {t('billing.unit_price', {
                price: data ? formatVnd(data.unitPrice) : '—',
              })}
            </Typography>
            <Typography sx={{ fontWeight: 700 }}>
              {t('billing.total_amount', {
                amount:
                  data && validQuantity
                    ? formatVnd(quantity * data.unitPrice)
                    : '—',
              })}
            </Typography>
          </Box>
          <Button
            type="submit"
            variant="contained"
            loading={isSubmitting}
            loadingPosition="start"
            disabled={busy || !validQuantity || !data?.checkoutEnabled}
          >
            {t(
              isSubmitting
                ? 'billing.creating_payment_link'
                : 'billing.purchase',
            )}
          </Button>
        </Stack>
      </Paper>
      <section className="panel" aria-busy={quota.loading}>
        <div className="panel-heading">
          <h2>{t('billing.order_history')}</h2>
          <Button
            size="small"
            onClick={() => void action.run(reload)}
            disabled={quota.loading || busy}
          >
            {t('common.refresh')}
          </Button>
        </div>
        {data?.ordersHistory.length ? (
          <div className="table-wrap">
            <Table size="small" aria-label={t('billing.order_history')}>
              <TableHead>
                <TableRow>
                  <TableCell>{t('billing.order_code')}</TableCell>
                  <TableCell>{t('billing.quantity')}</TableCell>
                  <TableCell>{t('billing.amount')}</TableCell>
                  <TableCell>{t('common.status')}</TableCell>
                  <TableCell>{t('billing.created_at')}</TableCell>
                  <TableCell>{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.ordersHistory.map((order) => (
                  <TableRow key={order.orderId}>
                    <TableCell component="th" scope="row">
                      {order.orderCode}
                    </TableCell>
                    <TableCell>
                      {t('billing.slot_count', { count: order.quantity })}
                    </TableCell>
                    <TableCell>{formatVnd(order.totalAmount)}</TableCell>
                    <TableCell>
                      <Badge
                        status={order.status}
                        label={t(`billing.order_${order.status}`)}
                      />
                    </TableCell>
                    <TableCell>{formatDate(order.createdAt)}</TableCell>
                    <TableCell>
                      {order.status === 'PENDING_PAYMENT' && (
                        <Stack
                          direction="row"
                          sx={{ flexWrap: 'wrap', gap: 0.5 }}
                        >
                          {order.checkoutUrl && (
                            <Button
                              size="small"
                              disabled={busy}
                              onClick={() =>
                                void action.run(async () => {
                                  if (order.checkoutUrl)
                                    openCheckout(order.checkoutUrl)
                                })
                              }
                            >
                              {t('billing.resume_payment')}
                            </Button>
                          )}
                          <Button
                            size="small"
                            disabled={busy}
                            onClick={() =>
                              void action.run(() =>
                                updateOrder(order.orderCode, 'sync'),
                              )
                            }
                          >
                            {t('billing.sync_payment')}
                          </Button>
                          <Confirm
                            title={t('billing.cancel_order_title')}
                            confirmLabel={t('billing.cancel_order')}
                            danger
                            disabled={busy}
                            onConfirm={() =>
                              action.run(() =>
                                updateOrder(order.orderCode, 'cancel'),
                              )
                            }
                          >
                            {t('billing.cancel_order_description', {
                              orderCode: order.orderCode,
                            })}
                          </Confirm>
                        </Stack>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <Empty
            title={t(
              quota.loading ? 'billing.loading_history' : 'billing.no_orders',
            )}
          />
        )}
        {(pages.length > 0 || data?.nextCursor) && (
          <div className="panel-foot">
            <Button
              size="small"
              disabled={!pages.length || quota.loading || busy}
              onClick={() => setPages((previous) => previous.slice(0, -1))}
            >
              {t('billing.previous_page')}
            </Button>
            <Button
              size="small"
              disabled={!data?.nextCursor || quota.loading || busy}
              onClick={() => {
                if (data?.nextCursor) setPages([...pages, data.nextCursor])
              }}
            >
              {t('billing.next_page')}
            </Button>
          </div>
        )}
      </section>
    </Stack>
  )
}
