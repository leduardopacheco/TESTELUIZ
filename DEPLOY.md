# Deploy — Fleet Manager

Stack gratuita: **Neon.tech** (DB) · **Fly.io** (Backend) · **Netlify** (Frontend)

---

## 1. Banco de dados — Neon.tech (~3 min)

1. Acesse [neon.tech](https://neon.tech) → criar conta → **New Project**
2. Nome: `fleet-manager` · Region: `US East (Ohio)`
3. Na tela do projeto, clique em **Connection string**
4. Selecione **Prisma** no dropdown — vai mostrar duas URLs:
   - `DATABASE_URL` (pooled) — copie
   - `DIRECT_URL` (direct) — copie

---

## 2. Backend — Fly.io (~10 min)

### Instalar CLI
```bash
brew install flyctl   # macOS
```

### Login e criar app
```bash
cd backend
flyctl auth login
flyctl launch --no-deploy   # escolha região: gru (São Paulo)
```
> Aceite o `fly.toml` existente quando perguntado.

### Configurar variáveis de ambiente
```bash
flyctl secrets set \
  DATABASE_URL="postgresql://..." \
  DIRECT_URL="postgresql://..." \
  JWT_SECRET="$(openssl rand -hex 32)" \
  JWT_REFRESH_SECRET="$(openssl rand -hex 32)" \
  JWT_EXPIRES_IN="8h" \
  CORS_ORIGIN="https://SEU-SITE.netlify.app" \
  NODE_ENV="production"
```

### Deploy
```bash
flyctl deploy
```

### Verificar
```bash
flyctl logs
# Deve aparecer: ✓ Server running · ✓ Database connected
```

A URL do backend será: `https://fleet-manager-api.fly.dev`

---

## 3. Frontend — Netlify (~5 min)

1. Acesse [netlify.com](https://netlify.com) → **Add new site** → **Import from Git**
2. Selecione o repositório `gregoryjereissati/pfi-fleet-manager`
3. Configurações de build:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `frontend/dist`
4. Em **Environment variables**, adicione:
   ```
   VITE_API_URL = https://fleet-manager-api.fly.dev
   ```
5. Clique em **Deploy site**

> O `netlify.toml` na raiz já define tudo isso automaticamente.

---

## 4. Atualizar CORS_ORIGIN no Fly.io

Após o Netlify gerar a URL do site (ex: `https://amazing-name-123.netlify.app`):

```bash
cd backend
flyctl secrets set CORS_ORIGIN="https://amazing-name-123.netlify.app"
flyctl deploy
```

---

## Resumo de custos

| Serviço | Plano | Limite |
|---------|-------|--------|
| Neon.tech | Free | 0.5 GB armazenamento |
| Fly.io | Free | 3 VMs 256MB, sempre ligado |
| Netlify | Free | 100 GB bandwidth/mês |

**Total: R$ 0,00/mês** para até ~50 usuários simultâneos.
