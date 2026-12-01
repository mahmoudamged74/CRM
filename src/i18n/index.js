import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import dayjs from 'dayjs'
import 'dayjs/locale/ar'
import bootstrapLtr from 'bootstrap/dist/css/bootstrap.min.css?url'
import bootstrapRtl from 'bootstrap/dist/css/bootstrap.rtl.min.css?url'
import ar from './locales/ar.json'
import en from './locales/en.json'
import { STORAGE_KEYS } from '@/utils/constants'

export const LANGUAGES = ['ar', 'en']
const saved = localStorage.getItem(STORAGE_KEYS.language)
const initial = LANGUAGES.includes(saved) ? saved : 'ar'

/** Applies <html lang/dir>, swaps Bootstrap LTR/RTL stylesheet and dayjs locale */
export function applyLanguage(lng) {
  const dir = lng === 'ar' ? 'rtl' : 'ltr'
  document.documentElement.lang = lng
  document.documentElement.dir = dir
  const link = document.getElementById('bootstrap-css')
  if (link) link.href = dir === 'rtl' ? bootstrapRtl : bootstrapLtr
  dayjs.locale(lng)
  localStorage.setItem(STORAGE_KEYS.language, lng)
}

i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  lng: initial,
  fallbackLng: 'ar',
  interpolation: { escapeValue: false },
})

applyLanguage(initial)
i18n.on('languageChanged', applyLanguage)

export const isRtl = () => i18n.language === 'ar'

export default i18n
