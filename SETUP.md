# Setup

## 1. Dipendenze

```bash
npm install
```

## 2. Variabili ambiente

Crea `.env.local` copiando `.env.example` e configura:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/shop_db"
IRON_SESSION_SECRET="secret-di-almeno-32-caratteri"
UPLOAD_DIR="storage/labels"
```

## 3. Database

Con PostgreSQL in esecuzione:

```bash
npx prisma migrate dev
npx prisma generate
npm run db:seed
```

Se vuoi creare o aggiornare solo l'admin senza resettare i dati:

```bash
npm run admin:create
```

## 4. Avvio

```bash
npm run dev
```

Apri `http://localhost:3000`.

## Account demo

Gli account del seed usano le credenziali configurate nelle variabili
d'ambiente. Non pubblicare mai il file `.env`.

## Verifiche

```bash
npx prisma validate
npm run type-check
npm run lint
npm run build
npm audit --omit=dev
```
