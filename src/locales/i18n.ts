import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { savedPreference, savePreference } from '../store/preferences'
import { languages } from './languages'

const supportedLngs = languages.map(({ code }) => code)
const savedLanguage = savedPreference('bktraffic:language')
const language = supportedLngs.find((code) => code === savedLanguage) ?? 'vi'
void i18n.use(initReactI18next).init({
  resources: Object.fromEntries(
    languages.map(({ code, translation }) => [code, { translation }]),
  ),
  lng: language,
  fallbackLng: 'vi',
  supportedLngs,
  keySeparator: false,
  interpolation: { escapeValue: false },
  initAsync: false,
})
document.documentElement.lang = language
document.title = i18n.t('app.title')
i18n.on('languageChanged', (lang) => {
  document.documentElement.lang = lang
  document.title = i18n.t('app.title')
  savePreference('bktraffic:language', lang)
})
export default i18n
