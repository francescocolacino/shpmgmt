# Shop Management System

Applicazione web per la gestione operativa di uno shop online: inventario, ordini, corrieri, consegne, etichette spedizione, import Excel e audit trail.

## Stack

- Next.js 16 App Router
- React 19
- TypeScript
- PostgreSQL
- Prisma ORM
- Tailwind CSS
- iron-session
- bcryptjs
- exceljs

## Funzionalita principali

- Registrazione e login con ruoli `ADMIN` e `CORRIERE`
- Approvazione, sospensione e gestione corrieri
- Inventario prodotti con brand, categorie, varianti, SKU, prezzi e scorte minime
- Import prodotti da file `.xlsx` con preview, mapping colonne e aggiornamento prodotti esistenti
- Creazione e modifica ordini con aggiornamento automatico delle scorte
- Movimenti magazzino per vendite, modifiche, annullamenti e import
- Upload/download etichette in storage privato, non sotto `public`
- Dashboard admin e corriere
- Vista consegne admin
- Log amministrativi in area impostazioni

## Setup rapido

1. Installa dipendenze:

```bash
npm install
```

2. Crea `.env.local` partendo da `.env.example` e configura almeno:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/shop_db"
IRON_SESSION_SECRET="secret-di-almeno-32-caratteri"
UPLOAD_DIR="storage/labels"
```

3. Applica migrazioni e genera il client Prisma:

```bash
npx prisma migrate dev
npx prisma generate
```

4. Carica dati demo:

```bash
npm run db:seed
```

Per creare o aggiornare solo l'account admin senza cancellare dati:

```bash
npm run admin:create
```

5. Avvia in sviluppo:

```bash
npm run dev
```

## Account demo

Le credenziali del seed vengono lette dalle variabili d'ambiente. Non sono
presenti password predefinite nel repository.

## Comandi utili

```bash
npm run type-check
npm run build
npx prisma validate
npx prisma studio
npm run db:seed
npm run admin:create
```

## Struttura essenziale

```text
app/
  admin/
    dashboard/
    inventory/
    inventory-movements/
    orders/
    couriers/
    deliveries/
    settings/
  courier/
    dashboard/
    orders/
    profile/
  api/
    auth/
    products/
    orders/
    couriers/
    import/
    inventory-movements/
lib/
  auth.ts
  db.ts
prisma/
  schema.prisma
  migrations/
  seed.ts
storage/
  labels/
```

## Note operative

- Le etichette sono salvate nella directory privata configurata con `UPLOAD_DIR`.
- L'import Excel supporta file `.xlsx`.
- In produzione usa `npx prisma migrate deploy`.
- `npm run db:push` resta utile solo per prototipi locali senza migrazioni.
