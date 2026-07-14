# Comandi rapidi

## Sviluppo

```bash
npm run dev
npm run type-check
npm run lint
npm run build
```

## Database

```bash
npx prisma validate
npx prisma migrate dev
npx prisma migrate deploy
npx prisma generate
npx prisma studio
npm run db:seed
npm run admin:create
npm run db:reset
```

`npm run db:push` e disponibile per prototipi locali senza migrazioni, ma il flusso principale del progetto usa `prisma migrate`.

## Sicurezza dipendenze

```bash
npm audit --omit=dev
```

## Avvio produzione locale

```bash
npm run build
npm start
```
