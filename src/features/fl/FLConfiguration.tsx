import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { Control, FieldPath } from 'react-hook-form'
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import type { ConfigResponse, FLSettings, QualityMode } from './flApi'

const modes = ['ABSOLUTE', 'RATIO', 'BOTH', 'DISABLED'] as const
const hasAbsolute = (mode: QualityMode) =>
  mode === 'ABSOLUTE' || mode === 'BOTH'
const hasRelative = (mode: QualityMode) => mode === 'RATIO' || mode === 'BOTH'
const numeric = (rule: z.ZodType<number>, key: string) =>
  z
    .string()
    .trim()
    .min(1, { error: 'fl.required' })
    .refine((value) => rule.safeParse(Number(value)).success, { error: key })
    .transform(Number)
const positiveInt = numeric(z.int().positive(), 'fl.positive_int')
const positive = numeric(z.number().positive(), 'fl.positive_number')
const required = z.string().trim().min(1, { error: 'fl.required' })

const schema = z.object({
  round: z
    .object({
      min_clients: positiveInt,
      max_clients: positiveInt,
      round_timeout_sec: positiveInt,
      schedule_cron: required.refine(
        (value) => value.split(/\s+/).length === 5,
        { error: 'fl.cron_error' },
      ),
      schedule_timezone: required.refine(
        (timeZone) => {
          try {
            new Intl.DateTimeFormat('en', { timeZone }).format()
          } catch {
            return false
          }
          return true
        },
        { error: 'fl.timezone_error' },
      ),
    })
    .refine((round) => round.min_clients < round.max_clients, {
      path: ['max_clients'],
      error: 'fl.clients_error',
    }),
  fedprox: z.object({
    proximal_mu: numeric(z.number().nonnegative(), 'fl.nonnegative_number'),
    learning_rate: positive,
    local_epochs: positiveInt,
    batch_size: positiveInt,
  }),
  quality_gate: z
    .object({
      mode: z.enum(modes),
      max_abs_loss: z.string(),
      max_loss_ratio_vs_baseline: z.string(),
    })
    .superRefine((gate, context) => {
      const fields = [
        ['max_abs_loss', hasAbsolute(gate.mode)],
        ['max_loss_ratio_vs_baseline', hasRelative(gate.mode)],
      ] as const
      for (const [field, active] of fields) {
        if (active && !positive.safeParse(gate[field]).success) {
          context.addIssue({
            code: 'custom',
            path: [field],
            message: 'fl.positive_number',
          })
        }
      }
    })
    .transform((gate): FLSettings['quality_gate'] => ({
      mode: gate.mode,
      ...(hasAbsolute(gate.mode)
        ? { max_abs_loss: Number(gate.max_abs_loss) }
        : {}),
      ...(hasRelative(gate.mode)
        ? {
            max_loss_ratio_vs_baseline: Number(gate.max_loss_ratio_vs_baseline),
          }
        : {}),
    })),
})

type Fields = z.input<typeof schema>
type FormControlType = Control<Fields, undefined, z.output<typeof schema>>

const roundFields = [
  'min_clients',
  'max_clients',
  'round_timeout_sec',
  'schedule_cron',
  'schedule_timezone',
] as const
const fedproxFields = [
  'proximal_mu',
  'learning_rate',
  'local_epochs',
  'batch_size',
] as const

export function FLConfiguration({
  snapshot,
  save,
  reload,
  conflict,
  loading,
}: {
  snapshot: ConfigResponse
  save: (value: FLSettings) => Promise<void>
  reload: () => void
  conflict: boolean
  loading: boolean
}) {
  const { t } = useTranslation()
  const { config } = snapshot
  const { control, handleSubmit, reset, formState } = useForm<
    Fields,
    undefined,
    z.output<typeof schema>
  >({
    resolver: zodResolver(schema),
    defaultValues: {
      round: {
        ...config.round,
        min_clients: String(config.round.min_clients),
        max_clients: String(config.round.max_clients),
        round_timeout_sec: String(config.round.round_timeout_sec),
      },
      fedprox: {
        proximal_mu: String(config.fedprox.proximal_mu),
        learning_rate: String(config.fedprox.learning_rate),
        local_epochs: String(config.fedprox.local_epochs),
        batch_size: String(config.fedprox.batch_size),
      },
      quality_gate: {
        mode: config.quality_gate.mode,
        max_abs_loss: config.quality_gate.max_abs_loss?.toString() ?? '',
        max_loss_ratio_vs_baseline:
          config.quality_gate.max_loss_ratio_vs_baseline?.toString() ?? '',
      },
    },
  })
  const mode = useWatch({ control, name: 'quality_gate.mode' })
  const { isDirty, isSubmitting } = formState

  return (
    <Stack
      component="form"
      noValidate
      onSubmit={handleSubmit(save)}
      spacing={1.5}
    >
      <Stack
        component="fieldset"
        disabled={isSubmitting || loading}
        spacing={1.5}
        sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}
      >
        <FormSection title={t('fl.round_settings')}>
          {roundFields.map((field) => (
            <ConfigField
              key={field}
              control={control}
              name={`round.${field}`}
              numeric={!field.startsWith('schedule_')}
            />
          ))}
        </FormSection>
        <FormSection title={t('fl.fedprox_settings')}>
          {fedproxFields.map((field) => (
            <ConfigField
              key={field}
              control={control}
              name={`fedprox.${field}`}
              numeric
            />
          ))}
        </FormSection>
        <FormSection title={t('fl.quality_gate')}>
          <FormControl sx={{ gridColumn: '1 / -1' }}>
            <FormLabel id="fl-quality-mode">{t('fl.mode')}</FormLabel>
            <Controller
              control={control}
              name="quality_gate.mode"
              render={({ field }) => (
                <RadioGroup
                  {...field}
                  ref={undefined}
                  row
                  aria-labelledby="fl-quality-mode"
                  sx={{ gap: { xs: 0, md: 1 } }}
                >
                  {modes.map((value, index) => (
                    <FormControlLabel
                      key={value}
                      value={value}
                      control={
                        <Radio
                          size="small"
                          slotProps={{
                            input: { ref: index === 0 ? field.ref : undefined },
                          }}
                        />
                      }
                      label={t(`fl.mode_${value}`)}
                    />
                  ))}
                </RadioGroup>
              )}
            />
          </FormControl>
          {hasRelative(mode) && (
            <Alert
              severity="warning"
              sx={{ gridColumn: '1 / -1', py: 0, alignItems: 'center' }}
            >
              Requires FL Server updated logic to read baseline_loss from Edge
              Agents
            </Alert>
          )}
          {hasAbsolute(mode) && (
            <ConfigField
              name="quality_gate.max_abs_loss"
              control={control}
              numeric
            />
          )}
          {hasRelative(mode) && (
            <ConfigField
              name="quality_gate.max_loss_ratio_vs_baseline"
              control={control}
              numeric
            />
          )}
        </FormSection>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        {conflict ? (
          <Button size="small" onClick={reload} disabled={loading}>
            {t('fl.reload_config')}
          </Button>
        ) : (
          <Button
            size="small"
            onClick={() => reset()}
            disabled={!isDirty || isSubmitting}
          >
            {t('fl.reset')}
          </Button>
        )}
        <Button
          size="small"
          type="submit"
          variant="contained"
          disabled={!isDirty || isSubmitting || conflict || loading}
        >
          {t(isSubmitting ? 'fl.saving' : 'fl.save')}
        </Button>
      </Stack>
    </Stack>
  )
}

function FormSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <Paper component="section" variant="outlined" sx={{ p: 2 }}>
      <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
      <Divider sx={{ my: 1.25 }} />
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(3, minmax(0, 1fr))',
          },
        }}
      >
        {children}
      </Box>
    </Paper>
  )
}

function ConfigField({
  control,
  name,
  numeric,
}: {
  control: FormControlType
  name: FieldPath<Fields>
  numeric: boolean
}) {
  const { t } = useTranslation()
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { ref, ...field }, fieldState }) => (
        <TextField
          {...field}
          inputRef={ref}
          required
          fullWidth
          size="small"
          type={numeric ? 'number' : 'text'}
          slotProps={{ htmlInput: numeric ? { step: 'any' } : undefined }}
          label={t(`fl.${name.split('.').at(-1)}`)}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message && t(fieldState.error.message)}
        />
      )}
    />
  )
}
