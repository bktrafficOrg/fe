import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Stack, Tab, Tabs, Typography } from '@mui/material'
import { Users } from './Users'
import { Requests } from './Requests'
import { UserStatistics } from './Statistics'

export default function UserManagement() {
  const { t } = useTranslation()
  const [tab, setTab] = useState(() =>
    new URLSearchParams(window.location.search).get('tab') === 'approvals'
      ? 'approvals'
      : 'users',
  )
  const [revision, setRevision] = useState(0)

  return (
    <Stack spacing={1.5}>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
        {t('admin.user_management')}
      </Typography>
      <Tabs
        value={tab}
        aria-label={t('admin.users_and_access')}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider', minHeight: 40 }}
        onChange={(_, value: string) => {
          setTab(value)
          const url = new URL(window.location.href)
          if (value === 'approvals') url.searchParams.set('tab', value)
          else url.searchParams.delete('tab')
          window.history.replaceState(null, '', url)
        }}
      >
        <Tab
          value="users"
          id="admin-tab-users"
          aria-controls="admin-panel-users"
          label={t('common.users')}
          sx={{ minHeight: 40 }}
        />
        <Tab
          value="approvals"
          id="admin-tab-approvals"
          aria-controls="admin-panel-approvals"
          label={t('admin.plan_approvals')}
          sx={{ minHeight: 40 }}
        />
      </Tabs>
      <Box
        role="tabpanel"
        id="admin-panel-users"
        aria-labelledby="admin-tab-users"
        hidden={tab !== 'users'}
      >
        {tab === 'users' && (
          <Stack spacing={1.5}>
            <UserStatistics key={revision} />
            <Users onChanged={() => setRevision((value) => value + 1)} />
          </Stack>
        )}
      </Box>
      <Box
        role="tabpanel"
        id="admin-panel-approvals"
        aria-labelledby="admin-tab-approvals"
        hidden={tab !== 'approvals'}
      >
        {tab === 'approvals' && <Requests />}
      </Box>
    </Stack>
  )
}
