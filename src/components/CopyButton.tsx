import { useEffect, useState } from 'react'
import CheckOutlined from '@mui/icons-material/CheckOutlined'
import ContentCopyOutlined from '@mui/icons-material/ContentCopyOutlined'
import { Box, IconButton, Tooltip } from '@mui/material'
import { useTranslation } from 'react-i18next'

export function CopyButton({ label, value }: { label: string; value: string }) {
  const { t } = useTranslation()
  const [feedback, setFeedback] = useState<{ copied: boolean }>()
  const message = feedback
    ? t(feedback.copied ? 'ui.copied' : 'ui.copy_failed')
    : label

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(undefined), 2000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback({ copied: true })
    } catch {
      setFeedback({ copied: false })
    }
  }

  return (
    <>
      <Tooltip title={message}>
        <IconButton
          size="small"
          aria-label={label}
          color={feedback?.copied ? 'success' : 'default'}
          onClick={() => void copy()}
        >
          {feedback?.copied ? (
            <CheckOutlined fontSize="small" />
          ) : (
            <ContentCopyOutlined fontSize="small" />
          )}
        </IconButton>
      </Tooltip>
      <Box
        component="span"
        role="status"
        sx={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
          clipPath: 'inset(50%)',
        }}
      >
        {feedback && message}
      </Box>
    </>
  )
}
