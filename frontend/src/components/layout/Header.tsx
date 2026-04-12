import { Bell, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { setLanguage, getCurrentLanguage } from '@/i18n'
import { alertsApi } from '@/services/api'

function LanguageToggle() {
  const { i18n } = useTranslation()
  const current = getCurrentLanguage()

  const toggle = () => {
    const next = current === 'pt-BR' ? 'en-US' : 'pt-BR'
    setLanguage(next)
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggle}
      className="text-xs font-medium px-2 h-8 text-muted-foreground hover:text-foreground"
      title={i18n.language === 'pt-BR' ? 'Switch to English' : 'Mudar para Português'}
    >
      {current === 'pt-BR' ? '🇧🇷 PT' : '🇺🇸 EN'}
    </Button>
  )
}

function AlertBell() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data } = useQuery({
    queryKey: ['alerts-count'],
    queryFn: () => alertsApi.count(),
    refetchInterval: 60_000,
  })
  const count = data?.count ?? 0

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => navigate('/alerts')}
      title={t('alerts.title')}
      className="relative"
    >
      <Bell className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Button>
  )
}

export function Header() {
  const { user, logout } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="h-16 border-b bg-background flex items-center justify-between px-6">
      <div />

      <div className="flex items-center gap-2">
        <LanguageToggle />

        <div className="w-px h-6 bg-border mx-1" />

        <AlertBell />

        <div className="w-px h-6 bg-border mx-1" />

        <span className="text-sm text-muted-foreground hidden sm:block">
          {user?.name}
        </span>

        <Button variant="ghost" size="icon" onClick={handleLogout} title={t('auth.logout')}>
          <LogOut className="h-5 w-5" />
        </Button>
      </div>
    </header>
  )
}
