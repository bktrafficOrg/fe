import i18n from '../locales/i18n'

const locale = () => (i18n.resolvedLanguage === 'en' ? 'en' : 'vi-VN')
export const formatDate = (value?: string) =>
  value
    ? new Intl.DateTimeFormat(locale(), {
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(value))
    : '—'

export const formatVnd = (amount: number) =>
  new Intl.NumberFormat(locale(), {
    style: 'currency',
    currency: 'VND',
  }).format(amount)
