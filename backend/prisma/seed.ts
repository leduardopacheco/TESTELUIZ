import { PrismaClient, UserRole, VehicleStatus, DriverStatus, ExpenseType, MaintenanceType, MaintenanceStatus, DocumentOwnerType } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.info('🌱 Seeding database...')

  // ── Clean up ─────────────────────────────────────────────────────────────
  await prisma.document.deleteMany()
  await prisma.maintenance.deleteMany()
  await prisma.expense.deleteMany()
  await prisma.vehicleDriver.deleteMany()
  await prisma.driver.deleteMany()
  await prisma.vehicle.deleteMany()
  await prisma.user.deleteMany()

  // ── Users ─────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Fleet@2026', 12)

  const admin = await prisma.user.create({
    data: {
      name: 'Administrador',
      email: 'admin@fleet.com',
      passwordHash,
      role: UserRole.ADMIN,
    },
  })

  const manager = await prisma.user.create({
    data: {
      name: 'Gestor de Frota',
      email: 'manager@fleet.com',
      passwordHash,
      role: UserRole.MANAGER,
    },
  })

  await prisma.user.create({
    data: {
      name: 'Operador',
      email: 'operator@fleet.com',
      passwordHash,
      role: UserRole.OPERATOR,
    },
  })

  console.info('✓ Users created (admin, manager, operator) — senha: Fleet@2026')

  // ── Vehicles ──────────────────────────────────────────────────────────────
  const vehicles = await Promise.all([
    prisma.vehicle.create({
      data: {
        plate: 'ABC-1234',
        brand: 'Ford',
        model: 'Transit',
        year: 2022,
        color: 'Branco',
        status: VehicleStatus.ACTIVE,
      },
    }),
    prisma.vehicle.create({
      data: {
        plate: 'DEF-5678',
        brand: 'Volkswagen',
        model: 'Delivery',
        year: 2021,
        color: 'Prata',
        status: VehicleStatus.ACTIVE,
      },
    }),
    prisma.vehicle.create({
      data: {
        plate: 'GHI-9012',
        brand: 'Fiat',
        model: 'Ducato',
        year: 2023,
        color: 'Branco',
        status: VehicleStatus.MAINTENANCE,
      },
    }),
    prisma.vehicle.create({
      data: {
        plate: 'JKL-3456',
        brand: 'Mercedes-Benz',
        model: 'Sprinter',
        year: 2020,
        color: 'Azul',
        status: VehicleStatus.ACTIVE,
      },
    }),
    prisma.vehicle.create({
      data: {
        plate: 'MNO-7890',
        brand: 'Renault',
        model: 'Master',
        year: 2019,
        color: 'Branco',
        status: VehicleStatus.INACTIVE,
      },
    }),
  ])

  console.info('✓ Vehicles created (5)')

  // ── Drivers ───────────────────────────────────────────────────────────────
  const now = new Date()

  const drivers = await Promise.all([
    prisma.driver.create({
      data: {
        name: 'Carlos Silva',
        cnhNumber: '12345678900',
        cnhExpiry: new Date(now.getFullYear() + 2, now.getMonth(), now.getDate()),
        phone: '(85) 99999-1111',
        email: 'carlos.silva@email.com',
        status: DriverStatus.ACTIVE,
      },
    }),
    prisma.driver.create({
      data: {
        name: 'Ana Oliveira',
        cnhNumber: '98765432100',
        cnhExpiry: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 10), // vence em 10 dias!
        phone: '(85) 99999-2222',
        email: 'ana.oliveira@email.com',
        status: DriverStatus.ACTIVE,
      },
    }),
    prisma.driver.create({
      data: {
        name: 'Roberto Mendes',
        cnhNumber: '11122233300',
        cnhExpiry: new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()),
        phone: '(85) 99999-3333',
        status: DriverStatus.INACTIVE,
      },
    }),
  ])

  console.info('✓ Drivers created (3) — Ana Oliveira CNH vence em 10 dias!')

  // ── Vehicle-Driver assignments ────────────────────────────────────────────
  await prisma.vehicleDriver.create({
    data: {
      vehicleId: vehicles[0].id,
      driverId: drivers[0].id,
      startDate: new Date(now.getFullYear(), now.getMonth() - 3, 1),
    },
  })

  await prisma.vehicleDriver.create({
    data: {
      vehicleId: vehicles[1].id,
      driverId: drivers[1].id,
      startDate: new Date(now.getFullYear(), now.getMonth() - 1, 15),
    },
  })

  console.info('✓ Vehicle-driver assignments created (2)')

  // ── Expenses ──────────────────────────────────────────────────────────────
  const expensesData = [
    { vehicleId: vehicles[0].id, type: ExpenseType.FUEL, amount: 350.0, date: -1 },
    { vehicleId: vehicles[0].id, type: ExpenseType.FUEL, amount: 420.5, date: -32 },
    { vehicleId: vehicles[1].id, type: ExpenseType.FUEL, amount: 280.0, date: -5 },
    { vehicleId: vehicles[1].id, type: ExpenseType.PARTS, amount: 1200.0, date: -45 },
    { vehicleId: vehicles[2].id, type: ExpenseType.SERVICES, amount: 800.0, date: -15 },
    { vehicleId: vehicles[2].id, type: ExpenseType.INSURANCE, amount: 2400.0, date: -90 },
    { vehicleId: vehicles[3].id, type: ExpenseType.FUEL, amount: 500.0, date: -3 },
    { vehicleId: vehicles[3].id, type: ExpenseType.FINES, amount: 293.47, date: -20 },
    { vehicleId: vehicles[0].id, type: ExpenseType.IPVA, amount: 1850.0, date: -60 },
    { vehicleId: vehicles[4].id, type: ExpenseType.OTHER, amount: 150.0, date: -10 },
  ]

  for (const e of expensesData) {
    const date = new Date()
    date.setDate(date.getDate() + e.date)
    await prisma.expense.create({
      data: {
        vehicleId: e.vehicleId,
        type: e.type,
        amount: e.amount,
        date,
        createdById: e.type === ExpenseType.FUEL ? manager.id : admin.id,
      },
    })
  }

  console.info('✓ Expenses created (10)')

  // ── Maintenances ──────────────────────────────────────────────────────────
  const maintenancesData = [
    {
      vehicleId: vehicles[0].id,
      type: MaintenanceType.PREVENTIVE,
      description: 'Troca de óleo e filtros',
      status: MaintenanceStatus.SCHEDULED,
      scheduledDate: 5, // em 5 dias
      cost: null,
    },
    {
      vehicleId: vehicles[1].id,
      type: MaintenanceType.PREVENTIVE,
      description: 'Revisão dos 30.000 km',
      status: MaintenanceStatus.COMPLETED,
      scheduledDate: -30,
      completedDate: -28,
      cost: 650.0,
    },
    {
      vehicleId: vehicles[2].id,
      type: MaintenanceType.CORRECTIVE,
      description: 'Substituição do alternador',
      status: MaintenanceStatus.OVERDUE,
      scheduledDate: -5, // atrasada
      cost: null,
    },
    {
      vehicleId: vehicles[3].id,
      type: MaintenanceType.PREVENTIVE,
      description: 'Alinhamento e balanceamento',
      status: MaintenanceStatus.SCHEDULED,
      scheduledDate: 12,
      cost: null,
    },
    {
      vehicleId: vehicles[0].id,
      type: MaintenanceType.CORRECTIVE,
      description: 'Reparo no sistema de freios',
      status: MaintenanceStatus.COMPLETED,
      scheduledDate: -60,
      completedDate: -58,
      cost: 980.0,
    },
  ]

  for (const m of maintenancesData) {
    const scheduledDate = new Date()
    scheduledDate.setDate(scheduledDate.getDate() + m.scheduledDate)

    const completedDate = m.completedDate ? new Date() : undefined
    if (completedDate && m.completedDate) {
      completedDate.setDate(completedDate.getDate() + m.completedDate)
    }

    await prisma.maintenance.create({
      data: {
        vehicleId: m.vehicleId,
        type: m.type,
        description: m.description,
        status: m.status,
        scheduledDate,
        completedDate: completedDate ?? null,
        cost: m.cost ?? null,
      },
    })
  }

  console.info('✓ Maintenances created (5) — 1 overdue, 1 due soon')

  // ── Documents ─────────────────────────────────────────────────────────────
  const documentsData = [
    {
      ownerType: DocumentOwnerType.VEHICLE,
      vehicleId: vehicles[0].id,
      driverId: null,
      type: 'CRLV',
      number: '2024001234',
      issueDate: new Date(now.getFullYear(), 0, 1),
      expiryDate: 25, // vence em 25 dias
    },
    {
      ownerType: DocumentOwnerType.VEHICLE,
      vehicleId: vehicles[1].id,
      driverId: null,
      type: 'CRLV',
      number: '2024005678',
      issueDate: new Date(now.getFullYear(), 0, 1),
      expiryDate: 180,
    },
    {
      ownerType: DocumentOwnerType.VEHICLE,
      vehicleId: vehicles[2].id,
      driverId: null,
      type: 'Seguro Obrigatório',
      number: 'SEG-2024-9012',
      issueDate: new Date(now.getFullYear(), 0, 15),
      expiryDate: 5, // crítico!
    },
    {
      ownerType: DocumentOwnerType.VEHICLE,
      vehicleId: vehicles[3].id,
      driverId: null,
      type: 'CRLV',
      number: '2024003456',
      issueDate: new Date(now.getFullYear(), 0, 1),
      expiryDate: 90,
    },
    {
      ownerType: DocumentOwnerType.DRIVER,
      vehicleId: null,
      driverId: drivers[0].id,
      type: 'CNH',
      number: drivers[0].cnhNumber,
      expiryDate: 365 * 2,
    },
    {
      ownerType: DocumentOwnerType.DRIVER,
      vehicleId: null,
      driverId: drivers[1].id,
      type: 'CNH',
      number: drivers[1].cnhNumber,
      expiryDate: 10, // crítico! Ana Oliveira
    },
  ]

  for (const d of documentsData) {
    const expiryDate = new Date()
    expiryDate.setDate(expiryDate.getDate() + d.expiryDate)

    await prisma.document.create({
      data: {
        ownerType: d.ownerType,
        vehicleId: d.vehicleId ?? undefined,
        driverId: d.driverId ?? undefined,
        type: d.type,
        number: d.number,
        issueDate: d.issueDate,
        expiryDate,
      },
    })
  }

  console.info('✓ Documents created (6) — 2 critical, 1 warning')
  console.info('')
  console.info('🎉 Seed completed!')
  console.info('')
  console.info('  Usuários de acesso:')
  console.info('  ┌─────────────────────────────┬──────────────┬────────────┐')
  console.info('  │ Email                        │ Senha        │ Perfil     │')
  console.info('  ├─────────────────────────────┼──────────────┼────────────┤')
  console.info('  │ admin@fleet.com              │ Fleet@2026   │ ADMIN      │')
  console.info('  │ manager@fleet.com            │ Fleet@2026   │ MANAGER    │')
  console.info('  │ operator@fleet.com           │ Fleet@2026   │ OPERATOR   │')
  console.info('  └─────────────────────────────┴──────────────┴────────────┘')
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
