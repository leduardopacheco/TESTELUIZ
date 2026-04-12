import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { documentsApi, vehiclesApi, driversApi, type Document, type DocumentOwnerType } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { formatDate, daysUntil } from '@/lib/utils'

const DOCUMENT_TYPES = ['CRLV', 'IPVA', 'Seguro', 'CNH', 'Licença', 'Outros']

// ── Expiry Badge ──────────────────────────────────────────────────────────────

function ExpiryBadge({ date }: { date: string }) {
  const days = daysUntil(date)
  if (days < 0) return <Badge variant="critical">Vencido</Badge>
  if (days <= 30) return (
    <Badge variant="warning" className="gap-1">
      <AlertTriangle className="h-3 w-3" />
      {days}d
    </Badge>
  )
  return <span className="text-sm text-muted-foreground">{formatDate(date)}</span>
}

// ── Document Form Dialog ──────────────────────────────────────────────────────

type DocumentFormData = {
  ownerType: DocumentOwnerType
  vehicleId: string
  driverId: string
  type: string
  number: string
  issueDate: string
  expiryDate: string
}

const emptyForm: DocumentFormData = {
  ownerType: 'VEHICLE',
  vehicleId: '',
  driverId: '',
  type: 'CRLV',
  number: '',
  issueDate: '',
  expiryDate: '',
}

function DocumentFormDialog({
  open,
  onClose,
  document,
}: {
  open: boolean
  onClose: () => void
  document?: Document
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const isEdit = !!document

  const [form, setForm] = useState<DocumentFormData>(() =>
    document
      ? {
          ownerType: document.ownerType,
          vehicleId: document.vehicleId ?? '',
          driverId: document.driverId ?? '',
          type: document.type,
          number: document.number ?? '',
          issueDate: document.issueDate?.split('T')[0] ?? '',
          expiryDate: document.expiryDate.split('T')[0],
        }
      : emptyForm
  )
  const [error, setError] = useState('')

  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles-all'],
    queryFn: () => vehiclesApi.list({ limit: 100 }),
    enabled: open,
  })

  const { data: driversData } = useQuery({
    queryKey: ['drivers-all'],
    queryFn: () => driversApi.list({ limit: 100 }),
    enabled: open,
  })

  const mutation = useMutation({
    mutationFn: (data: DocumentFormData) => {
      const payload = {
        ownerType: data.ownerType,
        vehicleId: data.ownerType === 'VEHICLE' ? data.vehicleId : undefined,
        driverId: data.ownerType === 'DRIVER' ? data.driverId : undefined,
        type: data.type,
        number: data.number || undefined,
        issueDate: data.issueDate || undefined,
        expiryDate: data.expiryDate,
      }
      return isEdit
        ? documentsApi.update(document!.id, payload)
        : documentsApi.create(payload as any)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      onClose()
    },
    onError: (err: any) => {
      setError(err?.response?.data?.message ?? t('errors.serverError'))
    },
  })

  const handleChange = (field: keyof DocumentFormData, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    setError('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const ownerMissing = form.ownerType === 'VEHICLE' ? !form.vehicleId : !form.driverId
    if (!form.type || !form.expiryDate || ownerMissing) {
      setError(t('errors.required'))
      return
    }
    mutation.mutate(form)
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('common.edit') : t('documents.new')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t('documents.ownerType')} *</Label>
              <Select value={form.ownerType} onValueChange={v => handleChange('ownerType', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="VEHICLE">{t('documents.ownerTypes.VEHICLE')}</SelectItem>
                  <SelectItem value="DRIVER">{t('documents.ownerTypes.DRIVER')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('documents.type')} *</Label>
              <Select value={form.type} onValueChange={v => handleChange('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DOCUMENT_TYPES.map(dt => (
                    <SelectItem key={dt} value={dt}>{dt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {form.ownerType === 'VEHICLE' ? (
              <div className="col-span-2 space-y-2">
                <Label>Veículo *</Label>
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
            ) : (
              <div className="col-span-2 space-y-2">
                <Label>Motorista *</Label>
                <Select value={form.driverId} onValueChange={v => handleChange('driverId', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o motorista..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(driversData?.data ?? []).map(d => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name} — CNH {d.cnhNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>{t('documents.number')}</Label>
              <Input
                value={form.number}
                onChange={e => handleChange('number', e.target.value)}
                placeholder="Número do documento"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('documents.issueDate')}</Label>
              <Input
                type="date"
                value={form.issueDate}
                onChange={e => handleChange('issueDate', e.target.value)}
              />
            </div>
            <div className="col-span-2 space-y-2">
              <Label>{t('documents.expiryDate')} *</Label>
              <Input
                type="date"
                value={form.expiryDate}
                onChange={e => handleChange('expiryDate', e.target.value)}
              />
            </div>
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

export function DocumentsPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { isAdmin, isManager } = useAuth()
  const canEdit = isAdmin || isManager

  const [search, setSearch] = useState('')
  const [ownerTypeFilter, setOwnerTypeFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editDocument, setEditDocument] = useState<Document | undefined>()

  const { data, isLoading } = useQuery({
    queryKey: ['documents', page, search, ownerTypeFilter],
    queryFn: () =>
      documentsApi.list({
        page,
        limit: 10,
        search: search || undefined,
        ownerType: ownerTypeFilter !== 'ALL' ? ownerTypeFilter : undefined,
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => documentsApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  })

  const handleEdit = (d: Document) => { setEditDocument(d); setDialogOpen(true) }
  const handleNew = () => { setEditDocument(undefined); setDialogOpen(true) }
  const handleClose = () => { setDialogOpen(false); setEditDocument(undefined) }

  const documents = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('documents.title')}
        description={t('documents.description')}
        action={
          canEdit ? (
            <Button onClick={handleNew}>
              <Plus className="h-4 w-4 mr-2" />
              {t('documents.new')}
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
            placeholder={`${t('common.search')} por número ou tipo...`}
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <Select value={ownerTypeFilter} onValueChange={v => { setOwnerTypeFilter(v); setPage(1) }}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={t('common.filter')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos</SelectItem>
            <SelectItem value="VEHICLE">{t('documents.ownerTypes.VEHICLE')}</SelectItem>
            <SelectItem value="DRIVER">{t('documents.ownerTypes.DRIVER')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('documents.ownerType')}</TableHead>
              <TableHead>Proprietário</TableHead>
              <TableHead>{t('documents.type')}</TableHead>
              <TableHead>{t('documents.number')}</TableHead>
              <TableHead>{t('documents.issueDate')}</TableHead>
              <TableHead>{t('documents.expiryDate')}</TableHead>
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
            ) : documents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canEdit ? 7 : 6} className="text-center py-8 text-muted-foreground">
                  {t('common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              documents.map(d => (
                <TableRow key={d.id}>
                  <TableCell>
                    <Badge variant="outline">
                      {t(`documents.ownerTypes.${d.ownerType}`)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {d.vehicle?.plate ?? d.driver?.name ?? '—'}
                  </TableCell>
                  <TableCell className="font-medium text-sm">{d.type}</TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {d.number ?? '—'}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {d.issueDate ? formatDate(d.issueDate) : '—'}
                  </TableCell>
                  <TableCell>
                    <ExpiryBadge date={d.expiryDate} />
                  </TableCell>
                  {canEdit && (
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(d)} title={t('common.edit')}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { if (confirm(t('common.confirmDelete'))) deleteMutation.mutate(d.id) }}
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

      <DocumentFormDialog open={dialogOpen} onClose={handleClose} document={editDocument} />
    </div>
  )
}
