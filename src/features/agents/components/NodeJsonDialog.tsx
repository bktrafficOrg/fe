import { useId, useRef, useState } from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useAction } from '../../../utils/forms'
import type { NamedRoute } from '../types'
import { parseNodeRoutes } from '../utils/parseNodeRoutes'

export function NodeJsonDialog({
  multiple = false,
  onClose,
  onSave,
}: {
  multiple?: boolean
  onClose: () => void
  onSave: (routes: NamedRoute[]) => Promise<void>
}) {
  const { t } = useTranslation()
  const titleId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [raw, setRaw] = useState('')
  const [routes, setRoutes] = useState<NamedRoute[]>([])
  const action = useAction()
  const valid =
    routes.length > 0 &&
    routes.every(({ nodeName }) => {
      const length = nodeName.trim().length
      return length > 0 && length <= 100
    })

  function preview(text: string, fileName?: string) {
    let parsed: NamedRoute[]
    try {
      parsed = parseNodeRoutes(text, fileName)
    } catch {
      throw new Error(t('agents.wizard_upload_error'))
    }
    if (!multiple && parsed.length !== 1)
      throw new Error(t('agents.upload_single_segment'))
    setRoutes(parsed)
  }

  async function readFile(file: File) {
    if (file.size > 1024 * 1024)
      throw new Error(t('agents.wizard_upload_error'))
    let text
    try {
      text = await file.text()
    } catch {
      throw new Error(t('agents.wizard_upload_error'))
    }
    setRaw(text)
    preview(text, file.name)
  }

  return (
    <Dialog
      open
      onClose={action.busy ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby={titleId}
    >
      <DialogTitle id={titleId}>{t('agents.wizard_upload_json')}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {routes.length ? (
            routes.map((route, index) => (
              <TextField
                key={index}
                name="nodeName"
                label={t('agents.wizard_new_node_name')}
                required
                size="small"
                disabled={action.busy}
                value={route.nodeName}
                slotProps={{ htmlInput: { maxLength: 100 } }}
                helperText={t('agents.upload_segment_preview', {
                  points: route.path.length,
                  count: route.path.length - 1,
                })}
                onChange={(event) => {
                  const nodeName = event.target.value
                  setRoutes(
                    routes.map((current, i) =>
                      i === index ? { ...current, nodeName } : current,
                    ),
                  )
                }}
              />
            ))
          ) : (
            <>
              <TextField
                label={t('agents.route_coordinates_json')}
                multiline
                minRows={3}
                disabled={action.busy}
                value={raw}
                onChange={(event) => setRaw(event.target.value)}
              />
              <Button
                size="small"
                disabled={action.busy || !raw.trim()}
                onClick={() => void action.run(async () => preview(raw))}
                sx={{ alignSelf: 'flex-start' }}
              >
                {t('agents.upload_preview_json')}
              </Button>
            </>
          )}
          <Button
            size="small"
            disabled={action.busy}
            sx={{ alignSelf: 'flex-start' }}
            onClick={() => fileInput.current?.click()}
          >
            {t('agents.upload_choose_file')}
          </Button>
          <input
            ref={fileInput}
            type="file"
            hidden
            disabled={action.busy}
            accept=".json,application/json"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) {
                setRoutes([])
                void action.run(() => readFile(file))
              }
            }}
          />
          {action.error && <Alert severity="error">{action.error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button size="small" onClick={onClose} disabled={action.busy}>
          {t('common.dismiss')}
        </Button>
        <Button
          size="small"
          variant="contained"
          disabled={!valid || action.busy}
          onClick={() =>
            void action.run(async () => {
              await onSave(
                routes.map((route) => ({
                  ...route,
                  nodeName: route.nodeName.trim(),
                })),
              )
              onClose()
            })
          }
        >
          {t('agents.builder_save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
