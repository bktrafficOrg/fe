import { useTranslation } from 'react-i18next'
import hero from '../assets/traffic-hero.webp'
import { PreferencesControls } from '../components/PreferencesControls'
import { Button } from '@mui/material'
import DnsOutlined from '@mui/icons-material/DnsOutlined'
import HubOutlined from '@mui/icons-material/HubOutlined'
import MapOutlined from '@mui/icons-material/MapOutlined'
import QueryStatsOutlined from '@mui/icons-material/QueryStatsOutlined'
import TerminalOutlined from '@mui/icons-material/TerminalOutlined'
import { Brand } from '../components/ui'

export default function Landing({
  onConsole,
  onMap,
}: {
  onConsole: () => void
  onMap: () => void
}) {
  const { t } = useTranslation()

  return (
    <div className="landing">
      <header className="landing-header">
        <div className="site-frame landing-nav">
          <Brand />
          <nav aria-label={t('landing.home')}>
            <a href="#he-thong">{t('landing.system')}</a>
            <a href="#quy-trinh">{t('landing.workflow')}</a>
            <Button
              variant="outlined"
              onClick={onConsole}
              startIcon={<TerminalOutlined />}
            >
              {t('console.console')}
            </Button>
            <PreferencesControls />
          </nav>
        </div>
      </header>
      <main>
        <section className="hero site-frame">
          <div className="hero-copy">
            <p className="overline">
              <span />
              {t('landing.traffic_data_platform')}
            </p>
            <h1>
              {t('landing.connecting')}
              <br /> <em>{t('landing.our_streets')}</em>
            </h1>
            <p className="hero-description">
              {t('landing.manage_edge_devices_link_roads_into')}
            </p>
            <div className="hero-actions">
              <Button
                variant="contained"
                size="large"
                onClick={onConsole}
                startIcon={<TerminalOutlined />}
              >
                {t('landing.open_console')}
              </Button>
              <Button
                variant="outlined"
                size="large"
                startIcon={<MapOutlined />}
                href="/"
                onClick={(event) => {
                  if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return
                  event.preventDefault()
                  onMap()
                }}
              >
                {t('traffic_map.open')}
              </Button>
              <a href="#he-thong">{t('landing.explore_the_system')}</a>
            </div>
          </div>
          <figure className="hero-media">
            <img
              src={hero}
              alt={t('landing.multi_level_urban_interchange_from_above')}
              fetchPriority="high"
            />
            <figcaption>
              <HubOutlined />{' '}
              <span>
                BKTraffic
                <strong>
                  {t('landing.edge_devices_and_the_road_network')}
                </strong>
              </span>
            </figcaption>
          </figure>
        </section>
        <section id="he-thong" className="system-strip">
          <div className="site-frame">
            <p className="overline">{t('landing.the_bktraffic_system')}</p>
            <h2>{t('landing.from_road_routes_to_traffic_data')}</h2>
            <div className="feature-grid">
              <article>
                <span className="feature-icon">
                  <DnsOutlined />
                </span>
                <h3>{t('landing.edge_devices')}</h3>
                <p>{t('landing.provision_agents_within_your_quota_manage')}</p>
              </article>
              <article>
                <span className="feature-icon">
                  <HubOutlined />
                </span>
                <h3>{t('landing.road_network')}</h3>
                <p>
                  {t('landing.register_routes_with_coordinates_roads_with')}
                </p>
              </article>
              <article>
                <span className="feature-icon">
                  <QueryStatsOutlined />
                </span>
                <h3>{t('landing.predictions_per_node')}</h3>
                <p>
                  {t('landing.devices_submit_predicted_speeds_and_confidence')}
                </p>
              </article>
            </div>
          </div>
        </section>
        <section id="quy-trinh" className="site-frame workflow">
          <div>
            <p className="overline">{t('landing.get_started')}</p>
            <h2>{t('landing.bring_your_devices_online')}</h2>
          </div>
          <ol>
            <li>{t('landing.sign_in_to_console_and_request')}</li>
            <li>{t('landing.create_an_agent_once_your_plan')}</li>
            <li>{t('landing.install_the_issued_api_key_on')}</li>
          </ol>
          <Button variant="contained" onClick={onConsole}>
            {t('landing.open_console')}
          </Button>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="site-frame">
          <Brand />
          <span>{t('landing.distributed_traffic_data_platform')}</span>
        </div>
      </footer>
    </div>
  )
}
