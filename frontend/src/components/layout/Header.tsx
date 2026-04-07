import { Bell, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'

export function Header() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="h-16 border-b bg-background flex items-center justify-between px-6">
      {/* Left: page context (rendered via children in future) */}
      <div />

      {/* Right: alerts + user actions */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/alerts')}
          title="Central de Alertas"
        >
          <Bell className="h-5 w-5" />
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        <span className="text-sm text-muted-foreground hidden sm:block">
          {user?.name}
        </span>

        <Button variant="ghost" size="icon" onClick={handleLogout} title="Sair">
          <LogOut className="h-5 w-5" />
        </Button>
      </div>
    </header>
  )
}
