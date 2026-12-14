# BookMentor

BookMentor is a monorepo for a reading-learning app: users discover books, subscribe to approved teachings, and read them in the web or mobile app.

## Current scope

- NestJS API, Next.js web app, and Expo mobile app.
- MySQL with Prisma, email/password authentication, recorded policy acceptance, book search, subscriptions, and in-app delivery history.
- AI provider catalog supports Gemini, Groq, and Hugging Face with configurable model names, priorities, token and daily request limits, reset dates, usage auditing, and quota fallback.
- Cloud AI, email, payments, OAuth, and Redis are **disabled by default**. Cloud AI must only be enabled after you verify that provider billing is disabled. Payment providers remain inactive; no live payment flow is available.
- Books and AI-generated teachings require administrator review before subscription/delivery.

This repository is an in-progress MVP, not a production-ready service. Do not expose a local development server as a production deployment.

## Requirements

- Node.js `>=22.22.3` and npm `>=9`.
- MySQL 8+ (XAMPP's MySQL works for local development).
- No paid services are required for local development. Google Books search is an optional external metadata lookup.

## Local setup (Windows / XAMPP)

1. Start MySQL in XAMPP and create a database named `booksmentor`.
2. From the repository root, install the locked dependencies:

   ```powershell
   npm ci
   ```

3. Copy `apps/api/.env.local.example` to `apps/api/.env`. Set `DATABASE_URL` to match your local MySQL username, password, and port. Keep `ENABLE_CLOUD_AI=false`, `ENABLE_LIVE_PAYMENTS=false`, and `USE_REDIS=false`.
4. Copy `apps/web/.env.local.example` to `apps/web/.env.local`.
5. From `apps/api`, generate the Prisma client and apply migrations:

   ```powershell
   npx prisma generate
   npx prisma migrate dev
   npx prisma db seed
   ```

6. Start the API and web app in separate terminals:

   ```powershell
   cd apps/api
   npm run dev
   ```

   ```powershell
   cd apps/web
   npm run dev
   ```

7. Open `http://localhost:3000`. The API is at `http://localhost:3001`; Swagger is at `http://localhost:3001/api/docs`.

The seed creates reference data and inactive provider catalog entries. An administrator account must be granted by a trusted operator; public registration never grants an administrator role.

## AI provider configuration

The AI catalog is disabled until explicitly configured. Before using a cloud free tier:

1. Verify directly with the provider that billing is disabled and no payment method or paid overage can be charged.
2. Set `ENABLE_CLOUD_AI=true` and configure only the provider keys you intend to use.
3. As an administrator, configure each catalog row with a currently supported model, conservative limits, reset date/period, and priority, then explicitly activate it.

The app never falls back to a paid model or activates a provider automatically. Provider quotas and free tiers change; catalog values are operator-supplied estimates, not a guarantee against provider-side charges. Leave cloud AI disabled if you cannot verify a zero-charge account configuration.

## Useful commands

From the repository root:

```powershell
npm run build
npm run test
```

In `apps/api`:

```powershell
npm test -- --runInBand
npx prisma validate
```

## Local safety notes

- Never commit `.env` files or real API credentials.
- Keep live payments, email sending, and Redis queues disabled unless separately reviewed and approved.
- AI-generated teachings stay drafts until an administrator approves them.
- Do not use the example environment values as production secrets.

See [docs/DESCRIPCION_PROYECTO.md](docs/DESCRIPCION_PROYECTO.md), [docs/TODO.md](docs/TODO.md), and [docs/politica-de-uso.md](docs/politica-de-uso.md) for product requirements and outstanding work.
