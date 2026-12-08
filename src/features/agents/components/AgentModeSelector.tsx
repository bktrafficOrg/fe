import { useId } from 'react'
import {
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { AgentFlMode } from '../types'

const modes = ['PUBLIC', 'PRIVATE'] as const

export function AgentModeSelector({
  value,
  onChange,
  disabled,
}: {
  value: AgentFlMode
  onChange: (mode: AgentFlMode) => void
  disabled?: boolean
}) {
  const { t } = useTranslation()
  const labelId = useId()

  return (
    <FormControl disabled={disabled}>
      <FormLabel id={labelId}>{t('agents.fl_participation')}</FormLabel>
      <RadioGroup
        aria-labelledby={labelId}
        value={value}
        onChange={(_, mode) => onChange(mode as AgentFlMode)}
      >
        {modes.map((mode) => (
          <FormControlLabel
            key={mode}
            value={mode}
            control={<Radio size="small" />}
            sx={{ alignItems: 'flex-start', mr: 0 }}
            label={
              <>
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ display: 'block', fontWeight: 600, mt: 0.75 }}
                >
                  {t(`agents.fl_option_${mode}`)}
                </Typography>
                <Typography
                  component="span"
                  variant="body2"
                  color="text.secondary"
                  sx={{ display: 'block' }}
                >
                  {t(`agents.fl_description_${mode}`)}
                </Typography>
              </>
            }
          />
        ))}
      </RadioGroup>
    </FormControl>
  )
}
