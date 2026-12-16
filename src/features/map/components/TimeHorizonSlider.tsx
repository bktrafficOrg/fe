import { Slider } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { defaultModelId, horizonsForModel } from '../forecastHorizons'
import type { AgentModelId } from '../../agents/types'

export function TimeHorizonSlider({
  modelId = defaultModelId,
  value,
  onChange,
}: {
  modelId?: AgentModelId
  value: number
  onChange: (minutes: number) => void
}) {
  const { t } = useTranslation()
  const forecastHorizons = horizonsForModel(modelId)
  const marks = [{ value: 0, label: t('traffic_map.now') }, ...forecastHorizons.map((minutes) => ({
    value: minutes,
    label: t('traffic_map.short_minutes', { minutes }),
  }))]
  const valueText = (minutes: number) =>
    minutes === 0 ? t('traffic_map.now') : t('traffic_map.minutes_ahead', { minutes })

  return (
    <Slider
      aria-label={t('traffic_map.select_horizon')}
      getAriaValueText={valueText}
      value={marks.some((mark) => mark.value === value) ? value : 0}
      min={0}
      max={forecastHorizons[forecastHorizons.length - 1]}
      step={null}
      size="small"
      marks={marks}
      onChange={(_, next) => onChange(next)}
      sx={{
        display: 'block',
        py: '11px',
        mb: 1.5,
        '@media (pointer: coarse)': { py: '11px' },
        '& .MuiSlider-markLabel': {
          typography: 'caption',
          lineHeight: 1.2,
          top: 22,
        },
        '& .MuiSlider-markLabel[data-index="0"]': {
          transform: 'translateX(-35%)',
        },
        [`& .MuiSlider-markLabel[data-index="${marks.length - 1}"]`]: {
          transform: 'translateX(-100%)',
        },
      }}
    />
  )
}
