.PHONY: help dev-up dev-down dev-logs migrate migrate-reset seed studio \
        backend-dev frontend-dev typecheck lint format install

# ── Default target ────────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "  Fleet Manager – Comandos de Desenvolvimento"
	@echo "  ─────────────────────────────────────────────"
	@echo "  make dev-up          Sobe Postgres + Redis em background"
	@echo "  make dev-down        Para e remove containers"
	@echo "  make dev-logs        Exibe logs dos containers"
	@echo "  make migrate         Executa migrations do Prisma"
	@echo "  make migrate-reset   Reseta o banco e re-executa todas as migrations"
	@echo "  make seed            Popula o banco com dados de demonstração"
	@echo "  make studio          Abre o Prisma Studio"
	@echo "  make backend-dev     Inicia o backend em modo watch"
	@echo "  make frontend-dev    Inicia o frontend em modo dev"
	@echo "  make install         Instala dependências do backend e frontend"
	@echo "  make typecheck       Roda tsc --noEmit em backend e frontend"
	@echo "  make lint            Roda ESLint em backend e frontend"
	@echo "  make format          Formata código com Prettier"
	@echo ""

# ── Infrastructure ────────────────────────────────────────────────────────────
dev-up:
	docker compose up -d postgres redis
	@echo "✓ Postgres e Redis rodando. Aguarde ~5s antes de migrar."

dev-down:
	docker compose down

dev-logs:
	docker compose logs -f postgres redis

# ── Database ──────────────────────────────────────────────────────────────────
migrate:
	cd backend && npx prisma migrate dev

migrate-reset:
	cd backend && npx prisma migrate reset --force

seed:
	cd backend && npx prisma db seed

studio:
	cd backend && npx prisma studio

# ── Development servers ───────────────────────────────────────────────────────
backend-dev:
	cd backend && npm run dev

frontend-dev:
	cd frontend && npm run dev

# ── Code quality ──────────────────────────────────────────────────────────────
install:
	cd backend && npm install
	cd frontend && npm install

typecheck:
	cd backend && npm run typecheck
	cd frontend && npm run typecheck

lint:
	cd backend && npm run lint
	cd frontend && npm run lint

format:
	cd backend && npm run format
	cd frontend && npm run format
