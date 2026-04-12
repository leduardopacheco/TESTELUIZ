import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Bell, Car, FileText, Wrench } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { AlertSeverityBadge } from '@/components/shared/StatusBadge'
import { Skeleton } from '@/components/ui/skeleton'
import { alertsApi, type Alert } from '@/services/api'
import { formatDate } from '@/lib/utils'

function AlertIcon({ type }: { type: Alert['type'] }) {
  if (type === 'CNH') return <Car className="h-5 w-5" />
  if (type === 'MAINTENANCE') return <Wrench className="h-5 w-5" />
  return <FileText className="h-5 w-5" />
}

function AlertCard({ alert }: { alert: Alert }) {
  const { t } = useTranslation()
  const bgMap = {
    CRITICAL: 'border-destructive/50 bg-destructive/5',
    WARNING: 'border-yellow-500/50 bg-yellow-500/5',
    INFO: 'border-blue-500/50 bg-blue-500/5',
  }

  return (
    <div className={`rounded-lg border p-4 flex items-start gap-4 ${bgMap[alert.severity]}`}>
      <div className="mt-0.5 text-muted-foreground">
        <AlertIcon type={alert.type} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-sm">{alert.title}</span>
          <AlertSeverityBadge severity={alert.severity} />
        </div>
        <p className="text-sm text-muted-foreground mt-1">{alert.description}</p>
        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
          <span>{alert.entityName}</span>
          <span>Vence: {formatDate(alert.expiryDate)}</span>
          <span className="font-medium">
            {alert.daysUntilExpiry < 0
              ? 'Vencido'
              : `${alert.daysUntilExpiry} ${t('alerts.daysUntilExpiry')}`
            }
          </span>
        </div>
      </div>
    </div>
  )
}

export function AlertsPage() {
  const { t } = useTranslation()

  const { data: alerts, isLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => alertsApi.list(60),
  })

  const critical = alerts?.filter(a => a.severity === 'CRITICAL') ?? []
  const warning = alerts?.filter(a => a.severity === 'WARNING') ?? []
  const info = alerts?.filter(a => a.severity === 'INFO') ?? []

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('alerts.title')}
        description={t('alerts.description')}
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : !alerts || alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground">
          <Bell className="h-10 w-10 opacity-30" />
          <p>{t('alerts.noAlerts')}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {critical.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-destructive uppercase tracking-wide">
                {t('alerts.severities.CRITICAL')} ({critical.length})
              </h2>
              {critical.map(a => <AlertCard key={a.id} alert={a} />)}
            </section>
          )}
          {warning.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-yellow-600 uppercase tracking-wide">
                {t('alerts.severities.WARNING')} ({warning.length})
              </h2>
              {warning.map(a => <AlertCard key={a.id} alert={a} />)}
            </section>
          )}
          {info.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-blue-600 uppercase tracking-wide">
                {t('alerts.severities.INFO')} ({info.length})
              </h2>
              {info.map(a => <AlertCard key={a.id} alert={a} />)}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
