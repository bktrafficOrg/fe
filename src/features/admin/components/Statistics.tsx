import { useTranslation } from 'react-i18next'
import { Box, LinearProgress, Stack } from '@mui/material'
import PeopleOutline from '@mui/icons-material/PeopleAltOutlined'
import LayersOutlined from '@mui/icons-material/LayersOutlined'
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined'
import { ConsoleStat } from '../../../components/ConsoleStat'
import { ErrorNote } from '../../../components/ui'
import { useResource } from '../../../hooks/useApi'

type UserStats = { totalUsers: number; activeUsers: number; totalAgentQuota: number }

export function UserStatistics() {
  const { t, i18n } = useTranslation()
  const { data, loading, error } = useResource<UserStats>('/admin/stats/users')
  const format = new Intl.NumberFormat(i18n.resolvedLanguage)
  const counts = [
    {
      label: t('admin.total_users'),
      icon: <PeopleOutline />,
      value: data?.totalUsers,
    },
    {
      label: t('admin.active_users'),
      icon: <LayersOutlined />,
      value: data?.activeUsers,
    },
    {
      label: t('admin.total_agent_quota'),
      icon: <Inventory2Outlined />,
      value: data?.totalAgentQuota,
    },
  ]
  return (
    <Stack spacing={1.25}>
      <ErrorNote error={error} />
      {loading && <LinearProgress aria-label={t('console.loading_page')} />}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 1,
        }}
      >
        {counts.map(({ label, icon, value }) => (
          <ConsoleStat
            key={label}
            icon={icon}
            label={label}
            value={value === undefined ? '—' : format.format(value)}
          />
        ))}
      </Box>
    </Stack>
  )
}
