import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Stack, Typography } from '@mui/material'
import { Users } from './Users'
import { UserStatistics } from './Statistics'

export default function UserManagement() {
  const { t } = useTranslation()
  const [revision, setRevision] = useState(0)

  return (
    <Stack spacing={1.5}>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
        {t('admin.user_management')}
      </Typography>
      <UserStatistics key={revision} />
      <Users onChanged={() => setRevision((value) => value + 1)} />
    </Stack>
  )
}
