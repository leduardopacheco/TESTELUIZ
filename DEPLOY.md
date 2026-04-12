# Deploy — Fleet Manager

Stack gratuita (sem cartão de crédito): **Neon.tech** (DB) · **Render.com** (Backend) · **Netlify** (Frontend) · **UptimeRobot** (anti-sleep)

---

## 1. Banco de dados — Neon.tech ✅ (já feito)

Migration já aplicada. Guarde as duas URLs:
- `DATABASE_URL` = `postgresql://neondb_owner:...@ep-soft-silence-acbakmqq.sa-east-1.aws.neon.tech/neondb?sslmode=require`
- `DIRECT_URL` = mesma URL acima

---

## 2. Backend — Render.com (~5 min)

1. Acesse [render.com](https://render.com) → **New** → **Web Service**
2. Conecte o repositório `gregoryjereissati/pfi-fleet-manager`
3. Render detecta o `render.yaml` automaticamente — clique **Apply**
4. Nas **Environment Variables**, preencha manualmente as 3 marcadas como `sync: false`:

   | Variável | Valor |
   |----------|-------|
   | `DATABASE_URL` | `postgresql://neondb_owner:npg_EKy0YxjmND4W@ep-soft-silence-acbakmqq.sa-east-1.aws.neon.tech/neondb?sslmode=require` |
   | `DIRECT_URL` | mesma URL acima |
   | `CORS_ORIGIN` | (preencher após criar o site no Netlify, ex: `https://fleet-manager.netlify.app`) |

5. Clique **Create Web Service** → aguardar ~3 min para o primeiro deploy

A URL do backend será algo como: `https://fleet-manager-api.onrender.com`

---

## 3. Frontend — Netlify (~5 min)

1. Acesse [netlify.com](https://netlify.com) → **Add new site** → **Import from Git**
2. Selecione `gregoryjereissati/pfi-fleet-manager`
3. O `netlify.toml` na raiz já configura tudo automaticamente
4. Em **Environment Variables**, adicione:

   | Variável | Valor |
   |----------|-------|
   | `VITE_API_URL` | `https://fleet-manager-api.onrender.com` |

5. Clique **Deploy site**

Após o deploy, copie a URL do Netlify e atualize `CORS_ORIGIN` no Render.

---

## 4. Anti-sleep — UptimeRobot (~2 min)

O Render free dorme após 15 min sem acesso. Para evitar:

1. Acesse [uptimerobot.com](https://uptimerobot.com) → criar conta gratuita
2. **New Monitor** → tipo **HTTP(s)**
3. URL: `https://fleet-manager-api.onrender.com/health`
4. Intervalo: **5 minutes**
5. Salvar

Pronto — o backend fica sempre acordado.

---

## Resumo final

| Serviço | URL | Custo |
|---------|-----|-------|
| Neon.tech | banco de dados | R$ 0 |
| Render.com | backend API | R$ 0 |
| Netlify | frontend | R$ 0 |
| UptimeRobot | anti-sleep | R$ 0 |
