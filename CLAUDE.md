# Football Predictor Dashboard

Dashboard web personal que analiza partidos de las 5 grandes ligas europeas y genera pronósticos y combinadas de apuestas usando Groq AI + datos de APIs gratuitas.

## Commands

- `pnpm dev` — Servidor de desarrollo en localhost:3000
- `pnpm build` — Build de producción
- `./node_modules/.bin/prisma db push` — Aplicar cambios de schema a la base de datos
- `./node_modules/.bin/prisma generate` — Regenerar cliente Prisma
- `./node_modules/.bin/prisma studio` — Ver base de datos en UI

## Tech Stack

Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui (manual) + Prisma v6 (SQLite) + Groq API + football-data.org + API-Football + The Odds API

## Architecture

- `src/app/` — Páginas y API routes (App Router)
- `src/app/api/` — Endpoints: matches, match/[id], combinadas, refresh
- `src/components/dashboard/` — Componentes de la vista principal
- `src/components/match/` — Componentes de la vista de partido individual
- `src/components/ui/` — Primitivos shadcn/ui (creados manualmente)
- `src/lib/` — Clientes de APIs externas, Groq, Prisma, lógica de negocio
- `src/types/index.ts` — Tipos TypeScript compartidos
- `prisma/schema.prisma` — Schema SQLite

## Key Patterns

- Cache agresivo en SQLite — respetar límite 100 req/día de API-Football
- Promise.allSettled siempre para llamadas a servicios externos
- Groq con `response_format: json_object` y temperatura 0.3
- SQLite en dev, Turso en producción Vercel

## Notas de setup

- Prisma v7 tiene breaking changes — usar v6 (ya instalado)
- shadcn/ui creado manualmente (sin CLI) por limitaciones de TTY en Windows
- `.env` (no `.env.local`) es el archivo que lee Prisma CLI
