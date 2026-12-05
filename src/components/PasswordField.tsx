import { useId, useState, type ReactNode } from 'react'
import {
  FormLabel,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
} from '@mui/material'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import { useTranslation } from 'react-i18next'

export function PasswordField({
  name,
  label,
  helperText,
  current = false,
  labelAction,
}: {
  name: string
  label: string
  helperText?: string
  current?: boolean
  labelAction?: ReactNode
}) {
  const { t } = useTranslation()
  const id = useId()
  const [visible, setVisible] = useState(false)
  const toggleLabel = t(
    visible ? 'auth.hide_password_field' : 'auth.show_password_field',
    { field: label },
  )

  const input = (
    <TextField
      id={id}
      name={name}
      label={labelAction ? undefined : label}
      type={visible ? 'text' : 'password'}
      autoComplete={current ? 'current-password' : 'new-password'}
      helperText={helperText}
      required
      fullWidth
      slotProps={{
        htmlInput: {
          minLength: current ? 1 : 6,
          maxLength: 1024,
          pattern: current ? undefined : String.raw`(?=.*\p{L})(?=.*[0-9]).*`,
        },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={toggleLabel}
                aria-pressed={visible}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setVisible((value) => !value)}
              >
                {visible ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  )

  if (!labelAction) return input
  return (
    <Stack spacing={1}>
      <Stack
        direction="row"
        sx={{ alignItems: 'baseline', justifyContent: 'space-between', gap: 1 }}
      >
        <FormLabel
          htmlFor={id}
          sx={{ typography: 'body2', fontWeight: 700, color: 'text.primary' }}
        >
          {label}
        </FormLabel>
        {labelAction}
      </Stack>
      {input}
    </Stack>
  )
}
