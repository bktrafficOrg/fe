import { Slider } from '@mui/material'
import { useTranslation } from 'react-i18next'

const maxHorizon = 60
const futureHorizons = [5, 15, 30, maxHorizon]

export function TimeHorizonSlider({
  value,
  onChange,
}: {
  value: number
  onChange: (minutes: number) => void
}) {
  const { t } = useTranslation()
  const marks = [
    { value: 0, label: t('traffic_map.now') },
    ...futureHorizons.map((minutes) => ({
      value: minutes,
      label: t('traffic_map.short_minutes', { minutes }),
    })),
  ]
  const valueText = (minutes: number) =>
    minutes === 0
      ? t('traffic_map.now')
      : t('traffic_map.minutes_ahead', { minutes })

  return (
    <Slider
      aria-label={t('traffic_map.horizon')}
      getAriaValueText={valueText}
      value={value}
      min={0}
      max={maxHorizon}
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
        '& .MuiSlider-markLabel[data-index="1"]': {
          transform: 'translateX(65%)',
        },
        [`& .MuiSlider-markLabel[data-index="${marks.length - 1}"]`]: {
          transform: 'translateX(-100%)',
        },
      }}
    />
  )
}
