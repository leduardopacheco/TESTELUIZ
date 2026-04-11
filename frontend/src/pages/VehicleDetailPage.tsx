import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Car, DollarSign, Wrench, FileText, UserPlus } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { VehicleStatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { vehiclesApi, driversApi, type Driver } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate } from '@/lib/utils'

type Tab = 'info' | 'expenses' | 'maintenances' | 'documents'

// ── Assign Driver Dialog ──────────────────────────────────────────────────────

function AssignDriverDialog({
  vehicleId,
  open,
  onClose,
}: {
  vehicleId: string
  open: boolean
  onClose: () => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [driverId, setDriverId] = useState('')
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0])
  const [error, setError] = useState('')

  const { data: driversData } = useQuery({
    queryKey: ['drivers-active'],
    queryFn: () => driversApi.list({ limit: 100, status: 'ACTIVE' }),
    enabled: open,
  })

  const mutation = useMutation({
    mutationFn: () => vehiclesApi.assignDriver(vehicleId, { driverId, startDate }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicle', vehicleId] })
      onClose()
    },
    onError: (err: any) => {
      setError(err?.response?.data?.message ?? t('errors.serverError'))
    },
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Atribuir Motorista</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Motorista *</Label>
            <Select value={driverId} onValueChange={setDriverId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um motorista..." />
              </SelectTrigger>
              <SelectContent>
                {(driversData?.data ?? []).map((d: Driver) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name} — CNH {d.cnhNumber}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Data de início *</Label>
            <Input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={!driverId || !startDate || mutation.isPending}
          >
            {mutation.isPending ? t('common.loading') : 'Atribuir'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { isAdmin, isManager } = useAuth()
  const canEdit = isAdmin || isManager

  const [activeTab, setActiveTab] = useState<Tab>('info')
  const [assignOpen, setAssignOpen] = useState(false)

  const { data: vehicle, isLoading } = useQuery({
    queryKey: ['vehicle', id],
    queryFn: () => vehiclesApi.get(id!),
    enabled: !!id,
  })

  const { data: expensesData } = useQuery({
    queryKey: ['vehicle-expenses', id],
    queryFn: () => vehiclesApi.getExpenses(id!, { limit: 20 }),
    enabled: !!id && activeTab === 'expenses',
  })

  const { data: maintenancesData } = useQuery({
    queryKey: ['vehicle-maintenances', id],
    queryFn: () => vehiclesApi.getMaintenances(id!, { limit: 20 }),
    enabled: !!id && activeTab === 'maintenances',
  })

  const { data: documentsData } = useQuery({
    queryKey: ['vehicle-documents', id],
    queryFn: () => vehiclesApi.getDocuments(id!, { limit: 20 }),
    enabled: !!id && activeTab === 'documents',
  })

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'info', label: 'Informações', icon: <Car className="h-4 w-4" /> },
    { key: 'expenses', label: t('nav.expenses'), icon: <DollarSign className="h-4 w-4" /> },
    { key: 'maintenances', label: t('nav.maintenances'), icon: <Wrench className="h-4 w-4" /> },
    { key: 'documents', label: t('nav.documents'), icon: <FileText className="h-4 w-4" /> },
  ]

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
      </div>
    )
  }

  if (!vehicle) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">{t('errors.notFound')}</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={`${vehicle.plate} — ${vehicle.brand} ${vehicle.model}`}
        description={`${vehicle.year}${vehicle.color ? ` · ${vehicle.color}` : ''}${vehicle.fuelType ? ` · ${vehicle.fuelType}` : ''}`}
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/vehicles')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t('common.back')}
            </Button>
            {canEdit && (
              <Button onClick={() => setAssignOpen(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Atribuir Motorista
              </Button>
            )}
          </div>
        }
      />

      {/* Status badge */}
      <div className="flex items-center gap-3">
        <VehicleStatusBadge status={vehicle.status} />
        {vehicle.mileage && (
          <Badge variant="outline">{vehicle.mileage.toLocaleString('pt-BR')} km</Badge>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b flex gap-1">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Dados do Veículo</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <InfoRow label={t('vehicles.plate')} value={vehicle.plate} mono />
              <InfoRow label={t('vehicles.brand')} value={vehicle.brand} />
              <InfoRow label={t('vehicles.model')} value={vehicle.model} />
              <InfoRow label={t('vehicles.year')} value={String(vehicle.year)} />
              <InfoRow label={t('vehicles.color')} value={vehicle.color} />
              <InfoRow label="Combustível" value={vehicle.fuelType} />
              <InfoRow
                label="Quilometragem"
                value={vehicle.mileage ? `${vehicle.mileage.toLocaleString('pt-BR')} km` : undefined}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Documentação</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <InfoRow label="RENAVAM" value={vehicle.renavam} mono />
              <InfoRow label="Chassi" value={vehicle.chassis} mono />
              <InfoRow label="Cadastro" value={formatDate(vehicle.createdAt)} />
              {vehicle.notes && (
                <div>
                  <p className="text-muted-foreground mb-1">Observações</p>
                  <p className="text-foreground">{vehicle.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'expenses' && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('common.date')}</TableHead>
                <TableHead>{t('expenses.type')}</TableHead>
                <TableHead>{t('expenses.description')}</TableHead>
                <TableHead className="text-right">{t('expenses.amount')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(expensesData?.data ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                    {t('common.noResults')}
                  </TableCell>
                </TableRow>
              ) : (
                (expensesData?.data ?? []).map(e => (
                  <TableRow key={e.id}>
                    <TableCell>{formatDate(e.date)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{e.type}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{e.description ?? '—'}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(e.amount)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {activeTab === 'maintenances' && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('maintenances.type')}</TableHead>
                <TableHead>{t('maintenances.description')}</TableHead>
                <TableHead>{t('common.status')}</TableHead>
                <TableHead>{t('maintenances.scheduledDate')}</TableHead>
                <TableHead className="text-right">{t('maintenances.cost')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(maintenancesData?.data ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                    {t('common.noResults')}
                  </TableCell>
                </TableRow>
              ) : (
                (maintenancesData?.data ?? []).map(m => (
                  <TableRow key={m.id}>
                    <TableCell><Badge variant="outline">{m.type}</Badge></TableCell>
                    <TableCell className="max-w-[200px] truncate">{m.description}</TableCell>
                    <TableCell>{m.status}</TableCell>
                    <TableCell>{formatDate(m.scheduledDate)}</TableCell>
                    <TableCell className="text-right">
                      {m.cost ? formatCurrency(m.cost) : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('documents.type')}</TableHead>
                <TableHead>{t('documents.number')}</TableHead>
                <TableHead>{t('documents.issueDate')}</TableHead>
                <TableHead>{t('documents.expiryDate')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(documentsData?.data ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                    {t('common.noResults')}
                  </TableCell>
                </TableRow>
              ) : (
                (documentsData?.data ?? []).map(d => (
                  <TableRow key={d.id}>
                    <TableCell>{d.type}</TableCell>
                    <TableCell className="font-mono text-sm">{d.number ?? '—'}</TableCell>
                    <TableCell>{d.issueDate ? formatDate(d.issueDate) : '—'}</TableCell>
                    <TableCell>{formatDate(d.expiryDate)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <AssignDriverDialog
        vehicleId={id!}
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
      />
    </div>
  )
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string
  value?: string
  mono?: boolean
}) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-medium ${mono ? 'font-mono text-xs' : ''}`}>
        {value ?? '—'}
      </span>
    </div>
  )
}
