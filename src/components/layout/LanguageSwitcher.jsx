import { useTranslation } from 'react-i18next'

export default function LanguageSwitcher({ className = 'icon-btn' }) {
  const { i18n, t } = useTranslation()
  const next = i18n.language === 'ar' ? 'en' : 'ar'
  return (
    <button
      type="button"
      className={className}
      onClick={() => i18n.changeLanguage(next)}
      title={t('common.switchLanguage')}
      style={{ fontSize: '0.85rem', fontWeight: 600 }}
    >
      {next === 'ar' ? 'ع' : 'EN'}
    </button>
  )
}
