import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Plus, Search, Eye, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { VehicleStatusBadge } from '@/components/shared/StatusBadge'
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
import { vehiclesApi, type Vehicle, type VehicleStatus } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { formatDate } from '@/lib/utils'

// ── Form state ────────────────────────────────────────────────────────────────

type VehicleFormData = {
  plate: string
  brand: string
  model: string
  year: string
  color: string
  fuelType: string
  mileage: string
  renavam: string
  chassis: string
  notes: string
  status: VehicleStatus
}

const emptyForm: VehicleFormData = {
  plate: '', brand: '', model: '', year: '',
  color: '', fuelType: '', mileage: '',
  renavam: '', chassis: '', notes: '',
  status: 'ACTIVE',
}

const FUEL_TYPES = ['Flex', 'Gasolina', 'Etanol', 'Diesel', 'Elétrico', 'Híbrido', 'GNV']

// ── Vehicle Form Dialog ───────────────────────────────────────────────────────

function VehicleFormDialog({
  open,
  onClose,
  vehicle,
}: {
  open: boolean
  onClose: () => void
  vehicle?: Vehicle
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const isEdit = !!vehicle

  const [form, setForm] = useState<VehicleFormData>(() =>
    vehicle
      ? {
          plate: vehicle.plate,
          brand: vehicle.brand,
          model: vehicle.model,
          year: String(vehicle.year),
          color: vehicle.color ?? '',
          fuelType: vehicle.fuelType ?? '',
          mileage: vehicle.mileage ? String(vehicle.mileage) : '',
          renavam: vehicle.renavam ?? '',
          chassis: vehicle.chassis ?? '',
          notes: vehicle.notes ?? '',
          status: vehicle.status,
        }
      : emptyForm
  )
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: (data: VehicleFormData) => {
      const payload = {
        plate: data.plate.toUpperCase(),
        brand: data.brand,
        model: data.model,
        year: Number(data.year),
        color: data.color || undefined,
        fuelType: data.fuelType || undefined,
        mileage: data.mileage ? Number(data.mileage) : undefined,
        renavam: data.renavam || undefined,
        chassis: data.chassis || undefined,
        notes: data.notes || undefined,
        status: data.status,
      }
      return isEdit
        ? vehiclesApi.update(vehicle!.id, payload)
        : vehiclesApi.create(payload as any)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
      onClose()
    },
    onError: (err: any) => {
      setError(err?.response?.data?.message ?? t('errors.serverError'))
    },
  })

  const handleChange = (field: keyof VehicleFormData, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    setError('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.plate || !form.brand || !form.model || !form.year) {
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
            {isEdit ? t('common.edit') : t('vehicles.new')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t('vehicles.plate')} *</Label>
              <Input
                value={form.plate}
                onChange={e => handleChange('plate', e.target.value.toUpperCase())}
                placeholder="ABC-1234"
                maxLength={8}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('common.status')}</Label>
              <Select value={form.status} onValueChange={v => handleChange('status', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">{t('vehicles.statuses.ACTIVE')}</SelectItem>
                  <SelectItem value="INACTIVE">{t('vehicles.statuses.INACTIVE')}</SelectItem>
                  <SelectItem value="MAINTENANCE">{t('vehicles.statuses.MAINTENANCE')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('vehicles.brand')} *</Label>
              <Input
                value={form.brand}
                onChange={e => handleChange('brand', e.target.value)}
                placeholder="Toyota"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('vehicles.model')} *</Label>
              <Input
                value={form.model}
                onChange={e => handleChange('model', e.target.value)}
                placeholder="Corolla"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('vehicles.year')} *</Label>
              <Input
                type="number"
                value={form.year}
                onChange={e => handleChange('year', e.target.value)}
                placeholder="2023"
                min={1950}
                max={new Date().getFullYear() + 1}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('vehicles.color')}</Label>
              <Input
                value={form.color}
                onChange={e => handleChange('color', e.target.value)}
                placeholder="Branco"
              />
            </div>
            <div className="space-y-2">
              <Label>Combustível</Label>
              <Select value={form.fuelType} onValueChange={v => handleChange('fuelType', v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {FUEL_TYPES.map(f => (
                    <SelectItem key={f} value={f}>{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quilometragem</Label>
              <Input
                type="number"
                value={form.mileage}
                onChange={e => handleChange('mileage', e.target.value)}
                placeholder="0"
                min={0}
              />
            </div>
            <div className="space-y-2">
              <Label>RENAVAM</Label>
              <Input
                value={form.renavam}
                onChange={e => handleChange('renavam', e.target.value)}
                placeholder="00000000000"
              />
            </div>
            <div className="space-y-2">
              <Label>Chassi</Label>
              <Input
                value={form.chassis}
                onChange={e => handleChange('chassis', e.target.value)}
                placeholder="9BWZZZ377VT004251"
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

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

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

export function VehiclesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { isAdmin, isManager } = useAuth()
  const canEdit = isAdmin || isManager

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editVehicle, setEditVehicle] = useState<Vehicle | undefined>()

  const { data, isLoading } = useQuery({
    queryKey: ['vehicles', page, search, statusFilter],
    queryFn: () =>
      vehiclesApi.list({
        page,
        limit: 10,
        search: search || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => vehiclesApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
  })

  const handleEdit = (v: Vehicle) => {
    setEditVehicle(v)
    setDialogOpen(true)
  }

  const handleNew = () => {
    setEditVehicle(undefined)
    setDialogOpen(true)
  }

  const handleClose = () => {
    setDialogOpen(false)
    setEditVehicle(undefined)
  }

  const vehicles = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('vehicles.title')}
        description={t('vehicles.description')}
        action={
          canEdit ? (
            <Button onClick={handleNew}>
              <Plus className="h-4 w-4 mr-2" />
              {t('vehicles.new')}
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
            placeholder={`${t('common.search')} por placa ou modelo...`}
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
            <SelectItem value="ACTIVE">{t('vehicles.statuses.ACTIVE')}</SelectItem>
            <SelectItem value="INACTIVE">{t('vehicles.statuses.INACTIVE')}</SelectItem>
            <SelectItem value="MAINTENANCE">{t('vehicles.statuses.MAINTENANCE')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('vehicles.plate')}</TableHead>
              <TableHead>{t('vehicles.brand')} / {t('vehicles.model')}</TableHead>
              <TableHead>{t('vehicles.year')}</TableHead>
              <TableHead>Combustível</TableHead>
              <TableHead>{t('vehicles.status')}</TableHead>
              <TableHead>Cadastro</TableHead>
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
            ) : vehicles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  {t('common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              vehicles.map(v => (
                <TableRow key={v.id} className="cursor-pointer hover:bg-muted/50">
                  <TableCell
                    className="font-mono font-semibold"
                    onClick={() => navigate(`/vehicles/${v.id}`)}
                  >
                    {v.plate}
                  </TableCell>
                  <TableCell onClick={() => navigate(`/vehicles/${v.id}`)}>
                    {v.brand} {v.model}
                  </TableCell>
                  <TableCell onClick={() => navigate(`/vehicles/${v.id}`)}>
                    {v.year}
                  </TableCell>
                  <TableCell onClick={() => navigate(`/vehicles/${v.id}`)}>
                    {v.fuelType ? (
                      <Badge variant="outline">{v.fuelType}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                  <TableCell onClick={() => navigate(`/vehicles/${v.id}`)}>
                    <VehicleStatusBadge status={v.status} />
                  </TableCell>
                  <TableCell
                    className="text-sm text-muted-foreground"
                    onClick={() => navigate(`/vehicles/${v.id}`)}
                  >
                    {formatDate(v.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => navigate(`/vehicles/${v.id}`)}
                        title={t('common.details')}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {canEdit && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(v)}
                            title={t('common.edit')}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              if (confirm(t('common.confirmDelete'))) {
                                deleteMutation.mutate(v.id)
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
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => p - 1)}
              disabled={!meta.hasPrevPage}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => p + 1)}
              disabled={!meta.hasNextPage}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <VehicleFormDialog
        open={dialogOpen}
        onClose={handleClose}
        vehicle={editVehicle}
      />
    </div>
  )
}
