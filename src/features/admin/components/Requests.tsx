import { useTranslation } from 'react-i18next'
import {
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material'
import CheckCircleOutline from '@mui/icons-material/CheckCircleOutlined'
import { formatDate } from '../../../utils/format'
import { api } from '../../../services/http'
import type { SubscriptionRequest } from '../../billing/types'
import { useList } from '../../../hooks/useApi'
import { Badge, Confirm, Empty, ErrorNote } from '../../../components/ui'
import { useAction } from '../../../utils/forms'

export function Requests() {
  const { t } = useTranslation()

  const list = useList<SubscriptionRequest>(
    '/users/subscription-requests',
    'requests',
  )
  const action = useAction()
  async function review(
    request: SubscriptionRequest,
    result: 'approve' | 'reject',
  ) {
    await api(
      `/users/subscription-requests/${request.subscriptionId}/${result}`,
      'POST',
    )
    await list.reload()
  }
  return (
    <>
      <div className="page-head">
        <div>
          <p className="overline">{t('admin.plan_requests')}</p>
          <h1>{t('admin.approvals')}</h1>
          <p>{t('admin.review_and_process_plan_requests_from')}</p>
        </div>
      </div>
      <ErrorNote error={action.error || list.error} />
      {action.success && (
        <Alert severity="success" className="notice">
          {action.success}
        </Alert>
      )}
      <section className="panel">
        <div className="panel-heading">
          <h2>{t('admin.pending_requests')}</h2>
          <Button
            size="small"
            onClick={() => void list.reload()}
            disabled={list.loading}
          >
            {t('common.refresh')}
          </Button>
        </div>
        {list.items.length > 0 ? (
          <div className="table-wrap">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('common.account')}</TableCell>
                  <TableCell>{t('common.plan')}</TableCell>
                  <TableCell>{t('admin.submitted')}</TableCell>
                  <TableCell>{t('common.status')}</TableCell>
                  <TableCell>{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {list.items.map((item) => (
                  <TableRow key={item.subscriptionId}>
                    <TableCell>{item.email}</TableCell>
                    <TableCell>
                      <strong>{item.plan}</strong>
                    </TableCell>
                    <TableCell>{formatDate(item.requestedAt)}</TableCell>
                    <TableCell>
                      <Badge
                        status="PENDING"
                        label={
                          item.approvedAt
                            ? t('common.awaiting_payment')
                            : undefined
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <div className="action-row compact">
                        {!item.approvedAt && (
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<CheckCircleOutline />}
                            disabled={action.busy}
                            onClick={() =>
                              void action.run(
                                () => review(item, 'approve'),
                                t('admin.request_approved'),
                              )
                            }
                          >
                            {t('admin.approve')}
                          </Button>
                        )}
                        <Confirm
                          title={t('admin.reject_this_request')}
                          confirmLabel={t('admin.reject')}
                          danger
                          disabled={action.busy || item.openCheckout}
                          onConfirm={() =>
                            action.run(
                              () => review(item, 'reject'),
                              t('admin.request_rejected'),
                            )
                          }
                        >
                          {t('admin.the_request_will_appear_as_rejected')}
                        </Confirm>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <Empty
            title={
              list.loading
                ? t('admin.loading_requests')
                : t('admin.no_pending_requests')
            }
          />
        )}
        {list.next && (
          <div className="panel-foot">
            <Button
              size="small"
              disabled={list.loading}
              onClick={() => void list.more()}
            >
              {t('admin.load_more_requests')}
            </Button>
          </div>
        )}
      </section>
    </>
  )
}
