import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { useAuth } from '@/hooks/useAuth'
import { authApi } from '@/services/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { t } = useTranslation()

  const loginSchema = z.object({
    email: z.string().email(t('errors.invalidEmail')),
    password: z.string().min(1, t('errors.required')),
  })

  type LoginForm = z.infer<typeof loginSchema>

  const [form, setForm] = useState<LoginForm>({ email: '', password: '' })
  const [errors, setErrors] = useState<Partial<LoginForm>>({})
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setErrors(prev => ({ ...prev, [e.target.name]: '' }))
    setApiError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const result = loginSchema.safeParse(form)
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors
      setErrors({
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      })
      return
    }

    setLoading(true)
    try {
      const { user, token } = await authApi.login(form.email, form.password)
      login(user, token)
      navigate('/dashboard')
    } catch {
      setApiError(t('auth.invalidCredentials'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-foreground">{t('auth.loginTitle')}</h2>
        <p className="text-sm text-muted-foreground mt-1">{t('auth.loginSubtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">{t('auth.email')}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="seu@email.com"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            disabled={loading}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">{t('auth.password')}</Label>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
            disabled={loading}
          />
          {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
        </div>

        {apiError && (
          <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2">
            <p className="text-sm text-destructive">{apiError}</p>
          </div>
        )}

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? t('common.loading') : t('auth.login')}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground mt-6">
        {t('auth.dontHaveAccount')}{' '}
        <Link to="/register" className="text-primary hover:underline font-medium">
          {t('auth.register')}
        </Link>
      </p>

      <div className="mt-6 p-3 rounded-md bg-muted text-xs text-muted-foreground space-y-1">
        <p className="font-medium">{t('auth.demoCredentials')}:</p>
        <p>admin@fleet.com · Fleet@2026 (Admin)</p>
        <p>manager@fleet.com · Fleet@2026 (Gestor)</p>
        <p>operator@fleet.com · Fleet@2026 (Operador)</p>
      </div>
    </div>
  )
}
