import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { DriverStatusBadge } from '@/components/shared/StatusBadge'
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
import { driversApi, type Driver, type DriverStatus } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { formatDate, daysUntil } from '@/lib/utils'

const CNH_CATEGORIES = ['A', 'B', 'AB', 'C', 'D', 'E', 'ACC']

// ── Driver Form Dialog ────────────────────────────────────────────────────────

type DriverFormData = {
  name: string
  cpf: string
  cnhNumber: string
  cnhCategory: string
  cnhExpiry: string
  phone: string
  email: string
  notes: string
  status: DriverStatus
}

const emptyForm: DriverFormData = {
  name: '', cpf: '', cnhNumber: '', cnhCategory: 'B',
  cnhExpiry: '', phone: '', email: '', notes: '', status: 'ACTIVE',
}

function DriverFormDialog({
  open,
  onClose,
  driver,
}: {
  open: boolean
  onClose: () => void
  driver?: Driver
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const isEdit = !!driver

  const [form, setForm] = useState<DriverFormData>(() =>
    driver
      ? {
          name: driver.name,
          cpf: driver.cpf ?? '',
          cnhNumber: driver.cnhNumber,
          cnhCategory: driver.cnhCategory ?? 'B',
          cnhExpiry: driver.cnhExpiry.split('T')[0],
          phone: driver.phone ?? '',
          email: driver.email ?? '',
          notes: driver.notes ?? '',
          status: driver.status,
        }
      : emptyForm
  )
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: (data: DriverFormData) => {
      const payload = {
        name: data.name,
        cpf: data.cpf || undefined,
        cnhNumber: data.cnhNumber,
        cnhCategory: data.cnhCategory || undefined,
        cnhExpiry: data.cnhExpiry,
        phone: data.phone || undefined,
        email: data.email || undefined,
        notes: data.notes || undefined,
        status: data.status,
      }
      return isEdit
        ? driversApi.update(driver!.id, payload)
        : driversApi.create(payload as any)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drivers'] })
      onClose()
    },
    onError: (err: any) => {
      setError(err?.response?.data?.message ?? t('errors.serverError'))
    },
  })

  const handleChange = (field: keyof DriverFormData, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    setError('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.cnhNumber || !form.cnhExpiry) {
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
            {isEdit ? t('common.edit') : t('drivers.new')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label>{t('drivers.name')} *</Label>
              <Input
                value={form.name}
                onChange={e => handleChange('name', e.target.value)}
                placeholder="Nome completo"
              />
            </div>
            <div className="space-y-2">
              <Label>CPF</Label>
              <Input
                value={form.cpf}
                onChange={e => handleChange('cpf', e.target.value)}
                placeholder="000.000.000-00"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('common.status')}</Label>
              <Select value={form.status} onValueChange={v => handleChange('status', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">{t('drivers.statuses.ACTIVE')}</SelectItem>
                  <SelectItem value="INACTIVE">{t('drivers.statuses.INACTIVE')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('drivers.cnhNumber')} *</Label>
              <Input
                value={form.cnhNumber}
                onChange={e => handleChange('cnhNumber', e.target.value)}
                placeholder="00000000000"
              />
            </div>
            <div className="space-y-2">
              <Label>Categoria CNH *</Label>
              <Select value={form.cnhCategory} onValueChange={v => handleChange('cnhCategory', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CNH_CATEGORIES.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('drivers.cnhExpiry')} *</Label>
              <Input
                type="date"
                value={form.cnhExpiry}
                onChange={e => handleChange('cnhExpiry', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('drivers.phone')}</Label>
              <Input
                value={form.phone}
                onChange={e => handleChange('phone', e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('drivers.email')}</Label>
              <Input
                type="email"
                value={form.email}
                onChange={e => handleChange('email', e.target.value)}
                placeholder="motorista@email.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Observações</Label>
            <Textarea
              value={form.notes}
              onChange={e => handleChange('notes', e.target.value)}
              placeholder="Observações adicionais..."
              rows={3}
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

// ── CNH Status helper ─────────────────────────────────────────────────────────

function CnhExpiryBadge({ expiry }: { expiry: string }) {
  const days = daysUntil(expiry)
  if (days < 0) return <Badge variant="critical">CNH Vencida</Badge>
  if (days <= 30) return (
    <Badge variant="warning" className="gap-1">
      <AlertTriangle className="h-3 w-3" />
      {days}d
    </Badge>
  )
  return <span className="text-sm text-muted-foreground">{formatDate(expiry)}</span>
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function DriversPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { isAdmin, isManager } = useAuth()
  const canEdit = isAdmin || isManager

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editDriver, setEditDriver] = useState<Driver | undefined>()

  const { data, isLoading } = useQuery({
    queryKey: ['drivers', page, search, statusFilter],
    queryFn: () =>
      driversApi.list({
        page,
        limit: 10,
        search: search || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => driversApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drivers'] }),
  })

  const handleEdit = (d: Driver) => { setEditDriver(d); setDialogOpen(true) }
  const handleNew = () => { setEditDriver(undefined); setDialogOpen(true) }
  const handleClose = () => { setDialogOpen(false); setEditDriver(undefined) }

  const drivers = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('drivers.title')}
        description={t('drivers.description')}
        action={
          canEdit ? (
            <Button onClick={handleNew}>
              <Plus className="h-4 w-4 mr-2" />
              {t('drivers.new')}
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
            placeholder={`${t('common.search')} por nome ou CPF...`}
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1) }}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={t('common.filter')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os status</SelectItem>
            <SelectItem value="ACTIVE">{t('drivers.statuses.ACTIVE')}</SelectItem>
            <SelectItem value="INACTIVE">{t('drivers.statuses.INACTIVE')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('drivers.name')}</TableHead>
              <TableHead>CPF</TableHead>
              <TableHead>CNH</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>{t('drivers.cnhExpiry')}</TableHead>
              <TableHead>{t('drivers.status')}</TableHead>
              <TableHead className="text-right">{t('common.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : drivers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  {t('common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              drivers.map(d => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {d.cpf ?? '—'}
                  </TableCell>
                  <TableCell className="font-mono text-sm">{d.cnhNumber}</TableCell>
                  <TableCell>
                    {d.cnhCategory ? (
                      <Badge variant="outline">{d.cnhCategory}</Badge>
                    ) : '—'}
                  </TableCell>
                  <TableCell>
                    <CnhExpiryBadge expiry={d.cnhExpiry} />
                  </TableCell>
                  <TableCell>
                    <DriverStatusBadge status={d.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {canEdit && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(d)}
                            title={t('common.edit')}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              if (confirm(t('common.confirmDelete'))) {
                                deleteMutation.mutate(d.id)
                              }
                            }}
                            title={t('common.delete')}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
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

      <DriverFormDialog open={dialogOpen} onClose={handleClose} driver={editDriver} />
    </div>
  )
}
