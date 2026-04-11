import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ptBR from './pt-BR.json'
import enUS from './en-US.json'

const SUPPORTED_LANGS = ['pt-BR', 'en-US']
const STORAGE_KEY = 'fleet-language'

function detectLanguage(): string {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved && SUPPORTED_LANGS.includes(saved)) return saved

  const browser = navigator.language
  if (SUPPORTED_LANGS.includes(browser)) return browser
  if (browser.startsWith('pt')) return 'pt-BR'
  return 'en-US'
}

export function setLanguage(lang: string) {
  localStorage.setItem(STORAGE_KEY, lang)
  i18n.changeLanguage(lang)
}

export function getCurrentLanguage(): string {
  return i18n.language
}

i18n.use(initReactI18next).init({
  resources: {
    'pt-BR': { translation: ptBR },
    'en-US': { translation: enUS },
  },
  lng: detectLanguage(),
  fallbackLng: 'pt-BR',
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
