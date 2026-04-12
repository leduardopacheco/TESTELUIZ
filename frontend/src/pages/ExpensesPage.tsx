import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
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
import { expensesApi, vehiclesApi, type Expense, type ExpenseType } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate } from '@/lib/utils'

const EXPENSE_TYPES: ExpenseType[] = ['FUEL', 'PARTS', 'SERVICES', 'FINES', 'IPVA', 'INSURANCE', 'OTHER']

// ── Expense Form Dialog ───────────────────────────────────────────────────────

type ExpenseFormData = {
  vehicleId: string
  type: ExpenseType
  amount: string
  description: string
  date: string
}

const emptyForm: ExpenseFormData = {
  vehicleId: '',
  type: 'FUEL',
  amount: '',
  description: '',
  date: new Date().toISOString().split('T')[0],
}

function ExpenseFormDialog({
  open,
  onClose,
  expense,
}: {
  open: boolean
  onClose: () => void
  expense?: Expense
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const isEdit = !!expense

  const [form, setForm] = useState<ExpenseFormData>(() =>
    expense
      ? {
          vehicleId: expense.vehicleId,
          type: expense.type,
          amount: String(expense.amount),
          description: expense.description ?? '',
          date: expense.date.split('T')[0],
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
    mutationFn: (data: ExpenseFormData) => {
      const payload = {
        vehicleId: data.vehicleId,
        type: data.type,
        amount: data.amount,
        description: data.description || undefined,
        date: data.date,
      }
      return isEdit
        ? expensesApi.update(expense!.id, payload)
        : expensesApi.create(payload as any)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      onClose()
    },
    onError: (err: any) => {
      setError(err?.response?.data?.message ?? t('errors.serverError'))
    },
  })

  const handleChange = (field: keyof ExpenseFormData, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    setError('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.vehicleId || !form.amount || !form.date) {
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
            {isEdit ? t('common.edit') : t('expenses.new')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label>{t('expenses.vehicle')} *</Label>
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
              <Label>{t('expenses.type')} *</Label>
              <Select value={form.type} onValueChange={v => handleChange('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EXPENSE_TYPES.map(type => (
                    <SelectItem key={type} value={type}>
                      {t(`expenses.types.${type}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('expenses.date')} *</Label>
              <Input
                type="date"
                value={form.date}
                onChange={e => handleChange('date', e.target.value)}
              />
            </div>
            <div className="col-span-2 space-y-2">
              <Label>{t('expenses.amount')} *</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={e => handleChange('amount', e.target.value)}
                placeholder="0,00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t('expenses.description')}</Label>
            <Textarea
              value={form.description}
              onChange={e => handleChange('description', e.target.value)}
              placeholder="Observações sobre a despesa..."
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

// ── Main Page ─────────────────────────────────────────────────────────────────

export function ExpensesPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { isAdmin, isManager } = useAuth()
  const canEdit = isAdmin || isManager

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editExpense, setEditExpense] = useState<Expense | undefined>()

  const { data, isLoading } = useQuery({
    queryKey: ['expenses', page, search, typeFilter],
    queryFn: () =>
      expensesApi.list({
        page,
        limit: 10,
        search: search || undefined,
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => expensesApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  })

  const handleEdit = (e: Expense) => { setEditExpense(e); setDialogOpen(true) }
  const handleNew = () => { setEditExpense(undefined); setDialogOpen(true) }
  const handleClose = () => { setDialogOpen(false); setEditExpense(undefined) }

  const expenses = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('expenses.title')}
        description={t('expenses.description')}
        action={
          canEdit ? (
            <Button onClick={handleNew}>
              <Plus className="h-4 w-4 mr-2" />
              {t('expenses.new')}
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
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={t('common.filter')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os tipos</SelectItem>
            {EXPENSE_TYPES.map(type => (
              <SelectItem key={type} value={type}>
                {t(`expenses.types.${type}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('expenses.date')}</TableHead>
              <TableHead>{t('expenses.vehicle')}</TableHead>
              <TableHead>{t('expenses.type')}</TableHead>
              <TableHead>{t('expenses.description')}</TableHead>
              <TableHead className="text-right">{t('expenses.amount')}</TableHead>
              {canEdit && <TableHead className="text-right">{t('common.actions')}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: canEdit ? 6 : 5 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : expenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canEdit ? 6 : 5} className="text-center py-8 text-muted-foreground">
                  {t('common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              expenses.map(e => (
                <TableRow key={e.id}>
                  <TableCell className="text-sm">{formatDate(e.date)}</TableCell>
                  <TableCell>
                    {e.vehicle
                      ? <span className="font-mono text-sm font-medium">{e.vehicle.plate}</span>
                      : <span className="text-muted-foreground text-sm">—</span>
                    }
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{t(`expenses.types.${e.type}`)}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                    {e.description ?? '—'}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(e.amount)}
                  </TableCell>
                  {canEdit && (
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(e)} title={t('common.edit')}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { if (confirm(t('common.confirmDelete'))) deleteMutation.mutate(e.id) }}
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

      <ExpenseFormDialog open={dialogOpen} onClose={handleClose} expense={editExpense} />
    </div>
  )
}
