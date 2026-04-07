import { useNavigate } from 'react-router-dom'
import { Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-6 px-4">
        <div className="flex justify-center">
          <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-muted">
            <Truck className="w-10 h-10 text-muted-foreground" />
          </div>
        </div>
        <div>
          <h1 className="text-6xl font-bold text-foreground">404</h1>
          <h2 className="text-xl font-semibold text-foreground mt-2">Página não encontrada</h2>
          <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
            A rota que você acessou não existe ou foi removida.
          </p>
        </div>
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={() => navigate(-1)}>
            Voltar
          </Button>
          <Button onClick={() => navigate('/dashboard')}>
            Ir para o Dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}
