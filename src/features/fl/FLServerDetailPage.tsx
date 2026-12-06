import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ArrowBack from '@mui/icons-material/ArrowBack'
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import { ErrorNote } from '../../components/ui'
import { useResource } from '../../hooks/useApi'
import { ApiError } from '../../services/http'
import { message } from '../../utils/forms'
import { FLConfiguration } from './FLConfiguration'
import { FLAuditHistory, FLOverview } from './FLServerPanels'
import {
  flApiPath,
  flPagePath,
  flPollMs,
  getFLConfig,
  patchFLConfig,
} from './flApi'
import type { ConfigResponse, FLServer, FLSettings } from './flApi'

const tabs = ['overview', 'configuration', 'audit_history'] as const

export default function FLServerDetailPage({
  serverId,
  navigate,
}: {
  serverId: string
  navigate: (path: string) => void
}) {
  const { t } = useTranslation()
  const [tab, setTab] = useState(0)
  const summaries = useResource<FLServer[]>(
    flApiPath,
    tab === 0 ? flPollMs : undefined,
  )
  const server = summaries.data?.find((entry) => entry.serverId === serverId)
  const [snapshot, setSnapshot] = useState<ConfigResponse>()
  const [request, setRequest] = useState(0)
  const [completed, setCompleted] = useState(-1)
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [notice, setNotice] = useState<{
    text: string
    severity: 'success' | 'warning' | 'error'
  }>()
  const loading = request !== completed

  useEffect(() => {
    let active = true
    void getFLConfig(serverId)
      .then(
        (result) => {
          if (!active) return
          setSnapshot(result)
          setConflict(false)
          setError('')
        },
        (error) => {
          if (active) setError(message(error))
        },
      )
      .finally(() => {
        if (active) setCompleted(request)
      })
    return () => {
      active = false
    }
  }, [serverId, request])

  async function save(values: FLSettings) {
    if (!snapshot || conflict || loading) return
    try {
      setSnapshot(await patchFLConfig(serverId, values, snapshot.etag))
      setNotice({ text: t('fl.saved'), severity: 'success' })
      summaries.reload()
    } catch (error) {
      if (error instanceof ApiError && error.status === 412) {
        setConflict(true)
        setNotice({ text: t('fl.conflict'), severity: 'warning' })
      } else {
        setNotice({ text: message(error), severity: 'error' })
      }
    }
  }

  return (
    <Stack spacing={1.5}>
      <Button
        size="small"
        color="inherit"
        startIcon={<ArrowBack fontSize="small" />}
        sx={{ alignSelf: 'flex-start' }}
        onClick={() => navigate(flPagePath)}
      >
        {t('fl.servers')}
      </Button>
      <Box>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          {server?.name ?? t('fl.server_details')}
        </Typography>
        <Typography
          component="code"
          variant="body2"
          color="text.secondary"
          sx={{ overflowWrap: 'anywhere' }}
        >
          {serverId}
        </Typography>
      </Box>
      <Tabs
        value={tab}
        onChange={(_, value: number) => setTab(value)}
        aria-label={t('fl.server_details')}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ minHeight: 42, borderBottom: 1, borderColor: 'divider' }}
      >
        {tabs.map((name, index) => (
          <Tab
            key={name}
            id={`fl-tab-${index}`}
            aria-controls={`fl-panel-${index}`}
            label={t(`fl.${name}`)}
            sx={{ minHeight: 42 }}
          />
        ))}
      </Tabs>
      <Box
        role="tabpanel"
        id="fl-panel-0"
        aria-labelledby="fl-tab-0"
        hidden={tab !== 0}
      >
        {tab === 0 && (
          <>
            <ErrorNote
              error={
                summaries.error ||
                (summaries.data && !server ? t('fl.server_missing') : '')
              }
            />
            {server ? (
              <FLOverview server={server} />
            ) : (
              summaries.loading && <LinearProgress />
            )}
          </>
        )}
      </Box>
      <Box
        role="tabpanel"
        id="fl-panel-1"
        aria-labelledby="fl-tab-1"
        hidden={tab !== 1}
      >
        {loading && <LinearProgress sx={{ mb: 1.5 }} />}
        <ErrorNote error={error} />
        {error && !loading && (
          <Button size="small" onClick={() => setRequest((value) => value + 1)}>
            {t('fl.retry')}
          </Button>
        )}
        {snapshot && (
          <FLConfiguration
            key={snapshot.etag}
            snapshot={snapshot}
            save={save}
            reload={() => setRequest((value) => value + 1)}
            conflict={conflict}
            loading={loading}
          />
        )}
      </Box>
      <Box
        role="tabpanel"
        id="fl-panel-2"
        aria-labelledby="fl-tab-2"
        hidden={tab !== 2}
      >
        {tab === 2 && <FLAuditHistory serverId={serverId} />}
      </Box>
      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={8000}
        onClose={() => setNotice(undefined)}
      >
        {notice ? (
          <Alert
            severity={notice.severity}
            onClose={() => setNotice(undefined)}
          >
            {notice.text}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Stack>
  )
}
