import { useEffect } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Container,
  Link,
  Stack,
  Typography,
} from '@mui/material'
import ExpandMore from '@mui/icons-material/ExpandMore'
import MapOutlined from '@mui/icons-material/MapOutlined'
import { useTranslation } from 'react-i18next'
import { PreferencesControls } from '../components/PreferencesControls'
import { Brand } from '../components/ui'
import { trafficColors } from '../features/map/traffic-style'

const sections = ['overview', 'map', 'privacy', 'faq'] as const
const mapSteps = ['search', 'read', 'forecast'] as const
const questions = ['freshness', 'line_styles', 'no_data', 'report'] as const

export default function Guide() {
  const { t } = useTranslation()
  const title = t('guide.title')
  const appTitle = t('app.title')

  useEffect(() => {
    document.title = `${title} | BKTraffic`
    return () => {
      document.title = appTitle
    }
  }, [title, appTitle])

  return (
    <>
      <Box
        component="header"
        sx={{
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 1.5,
          }}
        >
          <Brand />
          <PreferencesControls size="small" />
        </Container>
      </Box>
      <Container component="main" maxWidth="lg" sx={{ py: { xs: 4, md: 7 } }}>
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography component="h1" variant="h3" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          <Button href="/" variant="contained" startIcon={<MapOutlined />}>
            {t('traffic_map.open')}
          </Button>
        </Stack>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '220px minmax(0, 1fr)' },
            gap: { xs: 3, md: 5 },
            mt: 4,
          }}
        >
          <Stack
            component="nav"
            aria-label={t('guide.contents')}
            spacing={1}
            sx={{
              alignSelf: 'start',
              position: { md: 'sticky' },
              top: 24,
              borderInlineStart: 2,
              borderColor: 'divider',
              px: 2,
            }}
          >
            <Typography variant="subtitle2">{t('guide.contents')}</Typography>
            {sections.map((section) => (
              <Link key={section} href={`#${section}`} underline="hover">
                {t(`guide.${section}.title`)}
              </Link>
            ))}
          </Stack>
          <Stack
            spacing={4}
            sx={{
              '& > section': { scrollMarginTop: 24 },
              '& h2': { mb: 1.5, fontWeight: 700 },
            }}
          >
            <section id="overview" aria-labelledby="overview-heading">
              <Typography id="overview-heading" component="h2" variant="h5">
                {t('guide.overview.title')}
              </Typography>
              <Typography>{t('guide.overview.body')}</Typography>
            </section>
            <section id="map" aria-labelledby="map-heading">
              <Typography id="map-heading" component="h2" variant="h5">
                {t('guide.map.title')}
              </Typography>
              <Stack component="ol" spacing={1} sx={{ m: 0, pl: 3 }}>
                {mapSteps.map((step) => (
                  <Typography key={step} component="li">
                    {t(`guide.map.${step}`)}
                  </Typography>
                ))}
              </Stack>
              <Stack
                component="ul"
                direction="row"
                useFlexGap
                sx={{
                  listStyle: 'none',
                  flexWrap: 'wrap',
                  gap: 2,
                  p: 2,
                  mt: 2,
                  mb: 0,
                  bgcolor: 'background.paper',
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                }}
              >
                {Object.entries(trafficColors).map(([level, color]) => (
                  <Stack
                    key={level}
                    component="li"
                    direction="row"
                    spacing={0.75}
                    sx={{ alignItems: 'center' }}
                  >
                    <Box
                      aria-hidden="true"
                      sx={{
                        width: 16,
                        height: 4,
                        borderRadius: 1,
                        bgcolor: color,
                      }}
                    />
                    <Typography variant="body2">
                      {t(`traffic_map.level.${level}`)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </section>
            <section id="privacy" aria-labelledby="privacy-heading">
              <Typography id="privacy-heading" component="h2" variant="h5">
                {t('guide.privacy.title')}
              </Typography>
              <Typography>{t('guide.privacy.body')}</Typography>
            </section>
            <section id="faq" aria-labelledby="faq-heading">
              <Typography id="faq-heading" component="h2" variant="h5">
                {t('guide.faq.title')}
              </Typography>
              <Stack spacing={1}>
                {questions.map((question) => (
                  <Accordion
                    key={question}
                    variant="outlined"
                    disableGutters
                    sx={{ '&::before': { display: 'none' }, borderRadius: 1 }}
                  >
                    <AccordionSummary
                      id={`faq-${question}`}
                      aria-controls={`faq-${question}-answer`}
                      expandIcon={<ExpandMore />}
                    >
                      <Typography sx={{ fontWeight: 600 }}>
                        {t(`guide.faq.${question}.question`)}
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Typography>
                        {t(`guide.faq.${question}.answer`)}
                      </Typography>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Stack>
            </section>
          </Stack>
        </Box>
      </Container>
    </>
  )
}
