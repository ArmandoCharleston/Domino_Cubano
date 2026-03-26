# Domino Cubano

## Probar en local

### Requisitos

- Node.js 20+
- Docker Desktop (para PostgreSQL)

### 1. Base de datos

En la raíz del proyecto:

```bash
docker compose up -d
```

Postgres queda en **localhost:5433** (así no choca con otro servicio en el puerto 5432).

### 2. Variables de entorno

- Raíz: copia `.env.example` → `.env` si quieres un solo archivo de referencia.
- **Backend**: `backend/.env` debe incluir al menos `DATABASE_URL`, `JWT_SECRET` (ya hay valores por defecto para desarrollo).
- **Frontend** (opcional): `frontend/.env` con `VITE_API_URL=http://localhost:4000` o usa el valor por defecto del código.

### 3. Backend

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

API: `http://localhost:4000` — comprobar: `GET http://localhost:4000/api/health`

### 4. Frontend (otra terminal)

```bash
cd frontend
npm install
npm run dev
```

Abre la URL que muestre Vite (normalmente `http://localhost:5173`).

### Producción / build

```bash
cd backend && npm run build && npm start
cd frontend && npm run build && npm run preview
```
