import { useId, useState, type ReactNode, type Ref } from 'react'
import { Stack, TextField, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

const defaults = {
  interval: '*/5 * * * *',
  hourly: '0 * * * *',
  daily: '0 2 * * *',
  weekly: '0 2 * * mon',
}

const frequencies = ['interval', 'hourly', 'daily', 'weekly', 'custom'] as const
const intervals = [2, 5, 10, 15, 30]
const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
const hours = Array.from({ length: 24 }, (_, hour) => hour)
const minutes = Array.from({ length: 60 }, (_, minute) => minute)
const twoDigits = (value: number) => String(value).padStart(2, '0')

type Frequency = (typeof frequencies)[number]

function wholeNumber(field: string, max: number) {
  return /^\d+$/.test(field) && Number(field) <= max ? Number(field) : undefined
}

function readSchedule(parts: string[]) {
  if (parts.length !== 5) return
  const [minute, hour, day, month, weekday] = parts
  if (day !== '*' || month !== '*') return

  if (hour === '*' && weekday === '*') {
    const step = /^\*\/(\d+)$/.exec(minute)
    const interval = step && wholeNumber(step[1], 59)
    if (interval) return { frequency: 'interval', interval } as const
  }

  const minuteOfHour = wholeNumber(minute, 59)
  if (minuteOfHour === undefined) return
  if (hour === '*' && weekday === '*') {
    return { frequency: 'hourly', minute: minuteOfHour, interval: 1 } as const
  }

  const hourStep = /^\*\/(\d+)$/.exec(hour)
  const hourInterval = hourStep && wholeNumber(hourStep[1], 23)
  if (weekday === '*' && hourInterval) {
    return { frequency: 'hourly', minute: minuteOfHour, interval: hourInterval } as const
  }

  const hourOfDay = wholeNumber(hour, 23)
  if (hourOfDay === undefined) return
  if (weekday === '*') {
    return { frequency: 'daily', hour: hourOfDay, minute: minuteOfHour } as const
  }

  // APScheduler numbers weekdays from Monday. Write names to avoid ambiguity.
  const dayIndex = wholeNumber(weekday, 6)
  const dayName = dayIndex === undefined ? weekday.toLowerCase() : weekdays[dayIndex]
  if (weekdays.includes(dayName)) {
    return {
      frequency: 'weekly',
      hour: hourOfDay,
      minute: minuteOfHour,
      day: dayName,
    } as const
  }
}

export function CronScheduleBuilder({
  value,
  timeZone,
  onChange,
  onBlur,
  inputRef,
  disabled,
  error,
}: {
  value: string
  timeZone: string
  onChange: (cron: string) => void
  onBlur: () => void
  inputRef?: Ref<HTMLInputElement>
  disabled: boolean
  error?: string
}) {
  const { t } = useTranslation()
  const id = useId()
  const [custom, setCustom] = useState(false)
  const parts = value.trim().split(/\s+/)
  const schedule = readSchedule(parts)
  const visual = custom ? undefined : schedule
  const frequency = visual?.frequency ?? 'custom'
  const valid = parts.length === 5

  function updateField(index: number, field: string) {
    const fields = [...parts]
    fields[index] = field
    onChange(fields.join(' '))
  }

  function selectFrequency(next: Frequency) {
    setCustom(next === 'custom')
    if (next !== 'custom' && next !== schedule?.frequency) onChange(defaults[next])
  }

  let summary = t('fl.cron_runs_custom')
  if (schedule?.frequency === 'interval') {
    summary = t(
      60 % schedule.interval === 0 ? 'fl.cron_runs_interval' : 'fl.cron_runs_within_hour',
      { count: schedule.interval },
    )
  } else if (schedule?.frequency === 'hourly') {
    summary = t(
      schedule.interval === 1 ? 'fl.cron_runs_hourly'
        : 24 % schedule.interval === 0 ? 'fl.cron_runs_every_hours'
        : 'fl.cron_runs_within_day',
      { count: schedule.interval, minute: twoDigits(schedule.minute) },
    )
  } else if (schedule) {
    const time = `${twoDigits(schedule.hour)}:${twoDigits(schedule.minute)}`
    summary =
      schedule.frequency === 'daily'
        ? t('fl.cron_runs_daily', { time })
        : t('fl.cron_runs_weekly', { time, day: t(`fl.cron_day_${schedule.day}`) })
  }

  const selectProps = { onBlur, disabled }

  return (
    <Stack spacing={1} sx={{ gridColumn: '1 / -1', minWidth: 0 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ '& > .MuiTextField-root': { flex: 1, minWidth: 0 } }}
      >
        <ScheduleSelect
          id={`${id}-frequency`}
          label={t('fl.cron_frequency')}
          value={frequency}
          onChange={(value) => selectFrequency(value as Frequency)}
          {...selectProps}
        >
          {frequencies.map((option) => (
            <option key={option} value={option}>
              {t(`fl.cron_${option}`)}
            </option>
          ))}
        </ScheduleSelect>
        {frequency === 'custom' && (
          <TextField
            id={`${id}-expression`}
            label={t('fl.schedule_cron')}
            value={value}
            onChange={(event) => {
              setCustom(true)
              onChange(event.target.value)
            }}
            onBlur={onBlur}
            inputRef={inputRef}
            disabled={disabled}
            error={!valid || Boolean(error)}
            helperText={error ?? (!valid ? t('fl.cron_error') : undefined)}
            size="small"
            slotProps={{ htmlInput: { spellCheck: false } }}
          />
        )}
        {visual?.frequency === 'interval' && (
          <ScheduleSelect
            id={`${id}-interval`}
            label={t('fl.cron_interval_label')}
            value={visual.interval}
            onChange={(value) => updateField(0, `*/${value}`)}
            {...selectProps}
          >
            {[...new Set([...intervals, visual.interval])]
              .sort((a, b) => a - b)
              .map((interval) => (
                <option key={interval} value={interval}>
                  {t('fl.cron_every_minutes', { count: interval })}
                </option>
              ))}
          </ScheduleSelect>
        )}
        {visual?.frequency === 'hourly' && (
          <ScheduleSelect
            id={`${id}-hour-interval`}
            label={t('fl.cron_interval_label')}
            value={visual.interval}
            onChange={(value) => updateField(1, value === '1' ? '*' : `*/${value}`)}
            {...selectProps}
          >
            {hours.slice(1).map((interval) => (
              <option key={interval} value={interval}>
                {t('fl.cron_every_hours', { count: interval })}
              </option>
            ))}
          </ScheduleSelect>
        )}
        {visual?.frequency === 'weekly' && (
          <ScheduleSelect
            id={`${id}-day`}
            label={t('fl.cron_weekday')}
            value={visual.day}
            onChange={(value) => updateField(4, value)}
            {...selectProps}
          >
            {weekdays.map((day) => (
              <option key={day} value={day}>{t(`fl.cron_day_${day}`)}</option>
            ))}
          </ScheduleSelect>
        )}
        {(visual?.frequency === 'daily' || visual?.frequency === 'weekly') && (
          <ScheduleSelect
            id={`${id}-hour`}
            label={t('fl.cron_hour')}
            value={visual.hour}
            onChange={(value) => updateField(1, value)}
            {...selectProps}
          >
            {hours.map((hour) => (
              <option key={hour} value={hour}>{twoDigits(hour)}</option>
            ))}
          </ScheduleSelect>
        )}
        {visual && visual.frequency !== 'interval' && (
          <ScheduleSelect
            id={`${id}-minute`}
            label={t('fl.cron_minute')}
            value={visual.minute}
            onChange={(value) => updateField(0, value)}
            {...selectProps}
          >
            {minutes.map((minute) => (
              <option key={minute} value={minute}>
                {frequency === 'hourly' ? ':' : ''}{twoDigits(minute)}
              </option>
            ))}
          </ScheduleSelect>
        )}
      </Stack>
      {valid && (
        <Typography
          variant="caption"
          color="text.secondary"
          aria-live="polite"
          sx={{ overflowWrap: 'anywhere' }}
        >
          {t('fl.cron_preview', {
            summary,
            timeZone: timeZone.trim() || '—',
            cron: value.trim(),
          })}
        </Typography>
      )}
    </Stack>
  )
}

function ScheduleSelect({
  onChange,
  children,
  ...props
}: {
  id: string
  label: string
  value: string | number
  disabled: boolean
  onBlur: () => void
  onChange: (value: string) => void
  children: ReactNode
}) {
  return (
    <TextField
      {...props}
      onChange={(event) => onChange(event.target.value)}
      size="small"
      select
      slotProps={{ select: { native: true } }}
    >
      {children}
    </TextField>
  )
}
