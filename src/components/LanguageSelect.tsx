import { useId, useState } from 'react'
import { Button, Menu, MenuItem } from '@mui/material'
import ExpandMore from '@mui/icons-material/ExpandMore'
import { useTranslation } from 'react-i18next'

import { languages } from '../locales/languages'

export function LanguageSelect({ size }: { size: 'small' | 'medium' }) {
  const { t, i18n } = useTranslation()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const id = useId()
  const current = i18n.resolvedLanguage

  return (
    <>
      <Button
        size={size}
        id={id}
        color="inherit"
        aria-label={t('preferences.language')}
        aria-haspopup="menu"
        aria-controls={anchor ? id + '-menu' : undefined}
        aria-expanded={Boolean(anchor)}
        endIcon={<ExpandMore fontSize="small" />}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        {current?.toUpperCase()}
      </Button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        slotProps={{ list: { id: id + '-menu', 'aria-labelledby': id } }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
      >
        {languages.map(({ code, name }) => (
          <MenuItem
            key={code}
            lang={code}
            role="menuitemradio"
            aria-checked={current === code}
            selected={current === code}
            onClick={() => {
              setAnchor(null)
              void i18n.changeLanguage(code)
            }}
          >
            {name}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
