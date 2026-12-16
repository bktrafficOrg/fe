import { useTranslation } from 'react-i18next'
import {
  Box,
  Button,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { ErrorNote } from '../../components/ui'
import { useList, useResource } from '../../hooks/useApi'
import type { Page } from '../../services/http'
import { SchemaVersionChip } from '../../components/SchemaVersionChip'
import { VersionChip } from './FLStatus'
import { flPollMs, isOnline, serverApiPath } from './flApi'
import type { FLAudit, FLRound, FLServer, FLSnapshot } from './flApi'

function useDateLabel() {
  const { i18n } = useTranslation()
  const formatter = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
  return (date: string | null) =>
    date ? formatter.format(new Date(date)) : '—'
}

export function FLOverview({ server }: { server: FLServer }) {
  const { t } = useTranslation()
  const date = useDateLabel()
  const history = useResource<Page & { items: FLRound[] }>(
    `${serverApiPath(server.serverId)}/history`,
    flPollMs,
  )
  const observations = (history.data?.items ?? []).slice(0, 12).reverse()
  const max = Math.max(
    1,
    ...observations.map(({ validClientsCount }) => validClientsCount),
  )
  const online = isOnline(server)
  const stats = [
    [t('fl.round_status'), server.currentRoundStatus ?? '—'],
    [t('agents.wizard_model'), server.schemaVersion === 'lstm-v1'
      ? t('agents.wizard_model_v1')
      : server.schemaVersion === 'v1' ? t('agents.wizard_model_v2') : '—'],
    [t('agents.training_round'), server.currentRoundId ?? '—'],
    [t('fl.model_version'), server.currentModelVersion ?? '—'],
    [t('fl.valid_clients'), server.validClientsCount],
    [
      t('fl.training_enabled'),
      t(server.training_enabled ? 'fl.enabled' : 'fl.disabled'),
    ],
  ] as const
  return (
    <Stack spacing={1.5}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 1.5,
        }}
      >
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack
            direction="row"
            sx={{
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 0.5,
            }}
          >
            <Typography
              variant="subtitle1"
              component="h2"
              sx={{ fontWeight: 700 }}
            >
              {t('fl.latest_heartbeat')}
            </Typography>
            <Chip
              size="small"
              color={online ? 'success' : 'default'}
              label={t(online ? 'fl.online' : 'fl.offline')}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
            {date(server.lastHeartbeat)}
          </Typography>
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <SchemaVersionChip version={server.schemaVersion} />
            <VersionChip server={server} />
          </Stack>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Box
            component="dl"
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 1,
              m: 0,
            }}
          >
            {stats.map(([label, value]) => (
              <Box key={label}>
                <Typography
                  component="dt"
                  variant="caption"
                  color="text.secondary"
                >
                  {label}
                </Typography>
                <Typography
                  component="dd"
                  variant="body2"
                  sx={{ fontWeight: 600, m: 0, overflowWrap: 'anywhere' }}
                >
                  {value}
                </Typography>
              </Box>
            ))}
          </Box>
        </Paper>
      </Box>
      {observations.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography
            variant="subtitle1"
            component="h2"
            sx={{ fontWeight: 700 }}
            id="fl-client-chart"
          >
            {t('fl.client_trend')}
          </Typography>
          <Box
            component="ol"
            aria-labelledby="fl-client-chart"
            sx={{
              p: 0,
              m: 0,
              mt: 1,
              display: 'flex',
              alignItems: 'end',
              gap: 0.75,
              height: 48,
              listStyle: 'none',
            }}
          >
            {observations.map((entry, index) => (
              <Box
                component="li"
                key={index}
                title={`${date(entry.timestamp)} · ${entry.validClientsCount}`}
                aria-label={`${date(entry.timestamp)} · ${entry.validClientsCount}`}
                sx={{
                  flex: 1,
                  height: `${(100 * entry.validClientsCount) / max}%`,
                  minHeight: 2,
                  bgcolor: 'primary.main',
                  borderRadius: '3px 3px 0 0',
                }}
              />
            ))}
          </Box>
        </Paper>
      )}
    </Stack>
  )
}

function configChanges(oldValues: FLSnapshot, newValues: FLSnapshot) {
  const changes: { name: string; before: unknown; after: unknown }[] = []
  function compare(
    previous: Record<string, unknown>,
    next: Record<string, unknown>,
  ) {
    for (const name of new Set([
      ...Object.keys(previous),
      ...Object.keys(next),
    ])) {
      if (previous[name] !== next[name])
        changes.push({ name, before: previous[name], after: next[name] })
    }
  }
  compare(
    {
      training_enabled: oldValues.training_enabled,
      admission_policy: oldValues.admissionMode ?? 'ACCEPT_ALL',
    },
    {
      training_enabled: newValues.training_enabled,
      admission_policy: newValues.admissionMode ?? 'ACCEPT_ALL',
    },
  )
  for (const section of ['round', 'fedprox', 'quality_gate'] as const) {
    compare(oldValues[section], newValues[section])
  }
  return changes
}

export function FLAuditHistory({ serverId }: { serverId: string }) {
  const { t } = useTranslation()
  const date = useDateLabel()
  const audit = useList<FLAudit>(
    `${serverApiPath(serverId)}/audit-logs`,
    'items',
    'before',
  )
  const history = useList<FLRound>(
    `${serverApiPath(serverId)}/history`,
    'items',
    'before',
  )
  function valueLabel(value: unknown) {
    if (typeof value === 'boolean')
      return t(value ? 'fl.enabled' : 'fl.disabled')
    if (value === 'ACCEPT_ALL' || value === 'MANUAL')
      return t(`fl.admission_${value}`)
    return value == null ? '—' : String(value)
  }

  return (
    <Stack spacing={1.5}>
      <HistoryTable
        title={t('fl.audit_log')}
        resource={audit}
        headers={[t('fl.time'), t('fl.changed_by'), t('fl.changes')]}
        rows={audit.items.map((entry) => [
          date(entry.timestamp),
          <Typography
            key="actor"
            component="code"
            variant="caption"
            sx={{ overflowWrap: 'anywhere' }}
          >
            {entry.changedBy}
          </Typography>,
          <Fragment key="changes">
            <Typography variant="caption" color="text.secondary">
              v{entry.oldValues.configVersion} → v
              {entry.newValues.configVersion}
            </Typography>
            {configChanges(entry.oldValues, entry.newValues).map(
              ({ name, before, after }) => (
                <Typography
                  key={name}
                  variant="body2"
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  <strong>{t(`fl.${name}`)}</strong>
                  {' · '}
                  {valueLabel(before)} → {valueLabel(after)}
                </Typography>
              ),
            )}
          </Fragment>,
        ])}
      />
      <HistoryTable
        title={t('fl.round_history')}
        resource={history}
        headers={[
          t('fl.time'),
          t('fl.round_id'),
          t('fl.round_status'),
          t('fl.valid_clients'),
          t('fl.model_version'),
          t('fl.applied_version'),
        ]}
        rows={history.items.map((entry) => [
          date(entry.timestamp),
          entry.roundId ?? '—',
          entry.roundStatus,
          entry.validClientsCount,
          entry.modelVersion,
          `v${entry.appliedConfigVersion}`,
        ])}
      />
    </Stack>
  )
}

function HistoryTable({
  title,
  headers,
  rows,
  resource,
}: {
  title: string
  headers: string[]
  rows: ReactNode[][]
  resource: {
    loading: boolean
    error: string
    next: string | null
    more: () => void
    reload: () => void
  }
}) {
  const { t } = useTranslation()
  return (
    <Paper component="section" variant="outlined" sx={{ overflow: 'hidden' }}>
      <Typography
        variant="subtitle1"
        component="h2"
        sx={{ fontWeight: 700, px: 2, py: 1 }}
      >
        {title}
      </Typography>
      {resource.loading && <LinearProgress />}
      <ErrorNote error={resource.error} />
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small" aria-label={title}>
          <TableHead>
            <TableRow>
              {headers.map((header) => (
                <TableCell key={header}>{header}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={index} hover>
                {row.map((cell, column) => (
                  <TableCell key={column} sx={{ verticalAlign: 'top' }}>
                    {cell}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {!rows.length && !resource.loading && !resource.error && (
              <TableRow>
                <TableCell
                  colSpan={headers.length}
                  sx={{ color: 'text.secondary' }}
                >
                  {t('fl.no_history')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Box>
      {(resource.next || resource.error) && (
        <Button
          size="small"
          sx={{ m: 1 }}
          disabled={resource.loading}
          onClick={() => (resource.next ? resource.more() : resource.reload())}
        >
          {t(resource.error ? 'fl.retry' : 'fl.load_more')}
        </Button>
      )}
    </Paper>
  )
}
