import { useTranslation } from 'react-i18next'
import { Box, LinearProgress, Paper, Stack, Typography } from '@mui/material'
import PeopleOutline from '@mui/icons-material/PeopleAltOutlined'
import LayersOutlined from '@mui/icons-material/LayersOutlined'
import WorkspacePremiumOutlined from '@mui/icons-material/WorkspacePremiumOutlined'
import { ConsoleStat } from '../../../components/ConsoleStat'
import { ErrorNote } from '../../../components/ui'
import { useResource } from '../../../hooks/useApi'

type UserStats = { totalUsers: number; freeUsers: number; plusUsers: number }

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
      label: t('admin.free_users'),
      icon: <LayersOutlined />,
      value: data?.freeUsers,
    },
    {
      label: t('admin.plus_users'),
      icon: <WorkspacePremiumOutlined />,
      value: data?.plusUsers,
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
      {data && (
        <Paper
          component="section"
          variant="outlined"
          sx={{ p: 1.5, boxShadow: 1, borderRadius: 2 }}
        >
          <Typography variant="subtitle2" component="h2" sx={{ mb: 1 }}>
            {t('admin.subscription_breakdown')}
          </Typography>
          <Stack spacing={0.75}>
            {(
              [
                { label: 'FREE', count: data.freeUsers, color: 'success' },
                { label: 'PLUS', count: data.plusUsers, color: 'primary' },
                {
                  label: t('admin.other_users'),
                  count: Math.max(
                    0,
                    data.totalUsers - data.freeUsers - data.plusUsers,
                  ),
                  color: 'inherit',
                },
              ] as const
            ).map(({ label, count, color }) => (
              <Box
                key={label}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(68px, 112px) minmax(0, 1fr) 4ch',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <Typography variant="caption">{label}</Typography>
                <LinearProgress
                  aria-label={label}
                  variant="determinate"
                  value={data.totalUsers ? (count / data.totalUsers) * 100 : 0}
                  color={color}
                  sx={{ height: 6, borderRadius: 1 }}
                />
                <Typography variant="caption" align="right">
                  {format.format(count)}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Paper>
      )}
    </Stack>
  )
}
