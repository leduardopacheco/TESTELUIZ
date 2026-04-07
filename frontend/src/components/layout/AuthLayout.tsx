import { Outlet } from 'react-router-dom'
import { Truck } from 'lucide-react'

export function AuthLayout() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-4">
            <Truck className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-white">Fleet Manager</h1>
          <p className="text-slate-400 text-sm mt-1">Gestão Inteligente de Frotas</p>
        </div>

        {/* Form card */}
        <div className="bg-card rounded-xl shadow-2xl p-8 border border-border/50">
          <Outlet />
        </div>

        {/* Footer */}
        <p className="text-center text-slate-500 text-xs mt-6">
          FM-PFI-2026 · UNIFOR – Ciência da Computação
        </p>
      </div>
    </div>
  )
}
