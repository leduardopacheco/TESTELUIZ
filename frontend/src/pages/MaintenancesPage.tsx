import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { MaintenanceStatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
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
import { maintenancesApi, vehiclesApi, type Maintenance, type MaintenanceType, type MaintenanceStatus } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate } from '@/lib/utils'

// ── Maintenance Form Dialog ───────────────────────────────────────────────────

type MaintenanceFormData = {
  vehicleId: string
  type: MaintenanceType
  description: string
  status: MaintenanceStatus
  scheduledDate: string
  completedDate: string
  cost: string
  provider: string
  notes: string
}

const emptyForm: MaintenanceFormData = {
  vehicleId: '',
  type: 'PREVENTIVE',
  description: '',
  status: 'SCHEDULED',
  scheduledDate: new Date().toISOString().split('T')[0],
  completedDate: '',
  cost: '',
  provider: '',
  notes: '',
}

function MaintenanceFormDialog({
  open,
  onClose,
  maintenance,
}: {
  open: boolean
  onClose: () => void
  maintenance?: Maintenance
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const isEdit = !!maintenance

  const [form, setForm] = useState<MaintenanceFormData>(() =>
    maintenance
      ? {
          vehicleId: maintenance.vehicleId,
          type: maintenance.type,
          description: maintenance.description,
          status: maintenance.status,
          scheduledDate: maintenance.scheduledDate.split('T')[0],
          completedDate: maintenance.completedDate?.split('T')[0] ?? '',
          cost: maintenance.cost ? String(maintenance.cost) : '',
          provider: (maintenance as any).provider ?? '',
          notes: (maintenance as any).notes ?? '',
        }
      : emptyForm
  )
  const [error, setError] = useState('')

  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles-all'],
    queryFn: () => vehiclesApi.list({ limit: 100 }),
    enabled: open,
  })

  const mutation = useMutation({
    mutationFn: (data: MaintenanceFormData) => {
      const payload = {
        vehicleId: data.vehicleId,
        type: data.type,
        description: data.description,
        status: data.status,
        scheduledDate: data.scheduledDate,
        completedDate: data.completedDate || undefined,
        cost: data.cost ? data.cost : undefined,
        provider: data.provider || undefined,
        notes: data.notes || undefined,
      }
      return isEdit
        ? maintenancesApi.update(maintenance!.id, payload)
        : maintenancesApi.create(payload as any)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenances'] })
      onClose()
    },
    onError: (err: any) => {
      setError(err?.response?.data?.message ?? t('errors.serverError'))
    },
  })

  const handleChange = (field: keyof MaintenanceFormData, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    setError('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.vehicleId || !form.description || !form.scheduledDate) {
      setError(t('errors.required'))
      return
    }
    mutation.mutate(form)
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('common.edit') : t('maintenances.new')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label>{t('maintenances.vehicle')} *</Label>
              <Select value={form.vehicleId} onValueChange={v => handleChange('vehicleId', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o veículo..." />
                </SelectTrigger>
                <SelectContent>
                  {(vehiclesData?.data ?? []).map(v => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.plate} — {v.brand} {v.model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('maintenances.type')} *</Label>
              <Select value={form.type} onValueChange={v => handleChange('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PREVENTIVE">{t('maintenances.types.PREVENTIVE')}</SelectItem>
                  <SelectItem value="CORRECTIVE">{t('maintenances.types.CORRECTIVE')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('common.status')}</Label>
              <Select value={form.status} onValueChange={v => handleChange('status', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SCHEDULED">{t('maintenances.statuses.SCHEDULED')}</SelectItem>
                  <SelectItem value="COMPLETED">{t('maintenances.statuses.COMPLETED')}</SelectItem>
                  <SelectItem value="OVERDUE">{t('maintenances.statuses.OVERDUE')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('maintenances.scheduledDate')} *</Label>
              <Input
                type="date"
                value={form.scheduledDate}
                onChange={e => handleChange('scheduledDate', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('maintenances.completedDate')}</Label>
              <Input
                type="date"
                value={form.completedDate}
                onChange={e => handleChange('completedDate', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('maintenances.cost')}</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={form.cost}
                onChange={e => handleChange('cost', e.target.value)}
                placeholder="0,00"
              />
            </div>
            <div className="space-y-2">
              <Label>Prestador / Oficina</Label>
              <Input
                value={form.provider}
                onChange={e => handleChange('provider', e.target.value)}
                placeholder="Nome da oficina..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t('maintenances.description')} *</Label>
            <Textarea
              value={form.description}
              onChange={e => handleChange('description', e.target.value)}
              placeholder="Descreva o serviço a ser realizado..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>Observações</Label>
            <Textarea
              value={form.notes}
              onChange={e => handleChange('notes', e.target.value)}
              placeholder="Observações adicionais..."
              rows={2}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? t('common.loading') : t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function MaintenancesPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { isAdmin, isManager } = useAuth()
  const canEdit = isAdmin || isManager

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editMaintenance, setEditMaintenance] = useState<Maintenance | undefined>()

  const { data, isLoading } = useQuery({
    queryKey: ['maintenances', page, search, statusFilter, typeFilter],
    queryFn: () =>
      maintenancesApi.list({
        page,
        limit: 10,
        search: search || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => maintenancesApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenances'] }),
  })

  const handleEdit = (m: Maintenance) => { setEditMaintenance(m); setDialogOpen(true) }
  const handleNew = () => { setEditMaintenance(undefined); setDialogOpen(true) }
  const handleClose = () => { setDialogOpen(false); setEditMaintenance(undefined) }

  const maintenances = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('maintenances.title')}
        description={t('maintenances.description')}
        action={
          canEdit ? (
            <Button onClick={handleNew}>
              <Plus className="h-4 w-4 mr-2" />
              {t('maintenances.new')}
            </Button>
          ) : undefined
        }
      />

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder={`${t('common.search')} por veículo ou descrição...`}
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1) }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os tipos</SelectItem>
            <SelectItem value="PREVENTIVE">{t('maintenances.types.PREVENTIVE')}</SelectItem>
            <SelectItem value="CORRECTIVE">{t('maintenances.types.CORRECTIVE')}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1) }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder={t('common.filter')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os status</SelectItem>
            <SelectItem value="SCHEDULED">{t('maintenances.statuses.SCHEDULED')}</SelectItem>
            <SelectItem value="COMPLETED">{t('maintenances.statuses.COMPLETED')}</SelectItem>
            <SelectItem value="OVERDUE">{t('maintenances.statuses.OVERDUE')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('maintenances.vehicle')}</TableHead>
              <TableHead>{t('maintenances.type')}</TableHead>
              <TableHead>{t('maintenances.description')}</TableHead>
              <TableHead>{t('common.status')}</TableHead>
              <TableHead>{t('maintenances.scheduledDate')}</TableHead>
              <TableHead className="text-right">{t('maintenances.cost')}</TableHead>
              {canEdit && <TableHead className="text-right">{t('common.actions')}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: canEdit ? 7 : 6 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : maintenances.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canEdit ? 7 : 6} className="text-center py-8 text-muted-foreground">
                  {t('common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              maintenances.map(m => (
                <TableRow key={m.id}>
                  <TableCell>
                    {m.vehicle
                      ? <span className="font-mono text-sm font-medium">{m.vehicle.plate}</span>
                      : <span className="text-muted-foreground">—</span>
                    }
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{t(`maintenances.types.${m.type}`)}</Badge>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm">
                    {m.description}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {m.status === 'OVERDUE' && <AlertTriangle className="h-3 w-3 text-destructive" />}
                      <MaintenanceStatusBadge status={m.status} />
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{formatDate(m.scheduledDate)}</TableCell>
                  <TableCell className="text-right text-sm">
                    {m.cost ? formatCurrency(m.cost) : '—'}
                  </TableCell>
                  {canEdit && (
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(m)} title={t('common.edit')}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { if (confirm(t('common.confirmDelete'))) deleteMutation.mutate(m.id) }}
                          title={t('common.delete')}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {t('common.page')} {meta.page} {t('common.of')} {meta.totalPages}
            {' · '}{meta.total} registros
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={!meta.hasPrevPage}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={!meta.hasNextPage}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <MaintenanceFormDialog open={dialogOpen} onClose={handleClose} maintenance={editMaintenance} />
    </div>
  )
}
