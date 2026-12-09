import { useEffect, useRef, useState } from 'react'
import { FastForward, PlayArrow, Sync } from '@mui/icons-material'
import { Alert, Button, Snackbar, Stack, Tooltip } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { api } from '../../../services/http'
import { message } from '../../../utils/forms'
import type { Agent } from '../types'

const actions = [
  { command: 'FORCE_AGGREGATE', label: 'agents.aggregate_now', Icon: Sync },
  { command: 'FORCE_TRAIN', label: 'agents.train_now', Icon: PlayArrow },
  {
    command: 'FORCE_TRAIN_IGNORE_CKPT',
    label: 'agents.force_train_all',
    tooltip: 'agents.force_train_all_tooltip',
    Icon: FastForward,
  },
] as const

type Command = (typeof actions)[number]['command']

export function AgentQuickActions({ agent }: { agent: Agent }) {
  const { t } = useTranslation()
  const [sending, setSending] = useState<Command>()
  const [cooldown, setCooldown] = useState(false)
  const [feedback, setFeedback] = useState<{ severity: 'success' | 'error'; text: string }>()
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const disabled = agent.signalStatus !== 'CONNECTED' || Boolean(sending) || cooldown

  async function send(command: Command) {
    setSending(command)
    try {
      await api(`/agents/${encodeURIComponent(agent.agentId)}/commands`, 'POST', { command })
      setFeedback({ severity: 'success', text: t('agents.command_queued') })
      setCooldown(true)
      timer.current = setTimeout(() => setCooldown(false), 4000)
    } catch (error) {
      setFeedback({ severity: 'error', text: message(error) })
    } finally {
      setSending(undefined)
    }
  }

  return (
    <>
      <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap' }}>
        {actions.map((action) => {
          const button = (
            <Button
              variant="outlined"
              startIcon={<action.Icon />}
              disabled={disabled}
              loading={sending === action.command}
              onClick={() => void send(action.command)}
            >
              {t(action.label)}
            </Button>
          )
          return 'tooltip' in action ? (
            <Tooltip key={action.command} title={t(action.tooltip)} describeChild>
              <span>{button}</span>
            </Tooltip>
          ) : <span key={action.command}>{button}</span>
        })}
      </Stack>
      <Snackbar open={Boolean(feedback)} autoHideDuration={5000} onClose={() => setFeedback(undefined)}>
        <Alert severity={feedback?.severity} onClose={() => setFeedback(undefined)}>
          {feedback?.text}
        </Alert>
      </Snackbar>
    </>
  )
}
