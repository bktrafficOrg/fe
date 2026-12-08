import { useId, useState } from 'react'
import {
  Avatar,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Switch,
} from '@mui/material'
import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined'
import ArrowBack from '@mui/icons-material/ArrowBack'
import ChevronRight from '@mui/icons-material/ChevronRight'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import MenuBookOutlined from '@mui/icons-material/MenuBookOutlined'
import LanguageOutlined from '@mui/icons-material/LanguageOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import LoginOutlined from '@mui/icons-material/LoginOutlined'
import LogoutOutlined from '@mui/icons-material/LogoutOutlined'
import MapOutlined from '@mui/icons-material/MapOutlined'
import PersonAddAltOutlined from '@mui/icons-material/PersonAddAltOutlined'
import PersonOutlined from '@mui/icons-material/PersonOutlined'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import { useTranslation } from 'react-i18next'
import { languages } from '../locales/languages'
import { usePreferences } from '../store/preferences'

type AccountMenuProps = (
  | {
      name: string
      onBackToMap?: () => void
      onSettings: () => void
      onLogout: () => void
      disabled?: boolean
    }
  | { onSignIn: () => void; onRegister: () => void }
) & { onGuide?: () => void; triggerSize?: number }

export function AvatarDropdown(props: AccountMenuProps) {
  const { t, i18n } = useTranslation()
  const { mode, toggleMode } = usePreferences()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [view, setView] = useState<'account' | 'languages' | 'language-back'>(
    'account',
  )
  const id = useId()
  const guest = 'onSignIn' in props
  const { onGuide, triggerSize = 36 } = props
  const isDark = mode === 'dark'
  const activeLanguage = languages.find(
    ({ code }) => code === i18n.resolvedLanguage,
  )
  const actions = guest
    ? [
        { label: 'auth.sign_in', Icon: LoginOutlined, run: props.onSignIn },
        {
          label: 'auth.register',
          Icon: PersonAddAltOutlined,
          run: props.onRegister,
        },
      ]
    : [
        ...(props.onBackToMap
          ? [
              {
                label: 'console.back_to_map',
                Icon: MapOutlined,
                run: props.onBackToMap,
              },
            ]
          : []),
        {
          label: onGuide ? 'traffic_map.profile' : 'console.profile_settings',
          Icon: onGuide ? PersonOutlined : SettingsOutlined,
          run: props.onSettings,
        },
        {
          label: 'console.sign_out',
          Icon: LogoutOutlined,
          run: props.onLogout,
        },
      ]

  return (
    <>
      <IconButton
        id={id}
        aria-label={
          guest
            ? t('auth.guest_account_menu')
            : t('console.account_menu', { name: props.name })
        }
        aria-haspopup="menu"
        aria-controls={anchor ? id + '-menu' : undefined}
        aria-expanded={Boolean(anchor)}
        disabled={guest ? undefined : props.disabled}
        size="small"
        sx={{ width: triggerSize, height: triggerSize, p: 0 }}
        onClick={(event) => {
          setView('account')
          setAnchor(event.currentTarget)
        }}
      >
        {guest ? (
          <AccountCircleOutlined fontSize="small" />
        ) : (
          <Avatar
            aria-hidden="true"
            sx={{
              width: 32,
              height: 32,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              fontSize: '0.875rem',
              fontWeight: 700,
            }}
          >
            {Array.from(props.name)[0]?.toLocaleUpperCase()}
          </Avatar>
        )}
      </IconButton>
      <Menu
        open={Boolean(anchor)}
        anchorEl={anchor}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        onClose={() => setAnchor(null)}
        slotProps={{
          list: {
            id: id + '-menu',
            'aria-labelledby': id,
            dense: true,
            sx: {
              py: 0.5,
              '& .MuiMenuItem-root': {
                minHeight: 32,
                px: 1.5,
                py: 0.5,
                fontSize: '0.875rem',
                '& .MuiListItemIcon-root': { minWidth: 32 },
              },
              '& .MuiListItemText-primary': {
                fontSize: '0.875rem',
                lineHeight: 1.25,
              },
              '& .MuiListItemText-secondary': {
                fontSize: '0.75rem',
                lineHeight: 1.25,
              },
              '& .MuiMenuItem-root + .MuiDivider-root': { my: 0.5 },
            },
          },
          paper: { sx: { mt: 0.5, minWidth: onGuide ? 200 : 152 } },
        }}
      >
        {view === 'languages'
          ? [
              <MenuItem
                key="back"
                autoFocus
                onClick={() => setView('language-back')}
              >
                <ListItemIcon>
                  <ArrowBack fontSize="small" />
                </ListItemIcon>
                <ListItemText primary={t('preferences.language')} />
              </MenuItem>,
              ...languages.map(({ code, name }) => (
                <MenuItem
                  key={code}
                  lang={code}
                  selected={code === activeLanguage?.code}
                  role="menuitemradio"
                  aria-checked={code === activeLanguage?.code}
                  onClick={() => {
                    void i18n.changeLanguage(code)
                    setAnchor(null)
                  }}
                >
                  {name}
                </MenuItem>
              )),
            ]
          : [
              ...(onGuide
                ? [
                    <MenuItem
                      key="theme"
                      role="menuitemcheckbox"
                      aria-checked={isDark}
                      onClick={toggleMode}
                    >
                      <ListItemText primary={t('traffic_map.dark_mode')} />
                      <Stack
                        direction="row"
                        aria-hidden="true"
                        sx={{
                          alignItems: 'center',
                          ml: 1,
                          pointerEvents: 'none',
                        }}
                      >
                        <LightModeOutlined sx={{ fontSize: 16 }} />
                        <Switch
                          size="small"
                          checked={isDark}
                          slotProps={{ input: { tabIndex: -1 } }}
                        />
                        <DarkModeOutlined sx={{ fontSize: 16 }} />
                      </Stack>
                    </MenuItem>,
                    <MenuItem
                      key="language"
                      onClick={() => setView('languages')}
                      autoFocus={view === 'language-back'}
                    >
                      <ListItemIcon>
                        <LanguageOutlined fontSize="small" />
                      </ListItemIcon>
                      <ListItemText
                        primary={t('preferences.language')}
                        secondary={activeLanguage?.name}
                      />
                      <ChevronRight fontSize="small" />
                    </MenuItem>,
                    <MenuItem
                      key="guide"
                      onClick={() => {
                        setAnchor(null)
                        onGuide()
                      }}
                    >
                      <ListItemIcon>
                        <MenuBookOutlined fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={t('guide.title')} />
                    </MenuItem>,
                    <Divider key="account-divider" />,
                  ]
                : []),
              ...actions.map(({ label, Icon, run }) => (
                <MenuItem
                  key={label}
                  onClick={() => {
                    setAnchor(null)
                    run()
                  }}
                >
                  <ListItemIcon>
                    <Icon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>{t(label)}</ListItemText>
                </MenuItem>
              )),
            ]}
      </Menu>
    </>
  )
}
