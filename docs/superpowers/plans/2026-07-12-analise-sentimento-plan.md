# Análise de Sentimento (Atomize) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the "Sentimento" tab of the Atomize internal panel, where the Mestre (admin) uploads a CSV of student comments on video lessons and gets an AI-generated sentiment breakdown, trend chart, module ranking, and qualitative summaries per module.

**Architecture:** Next.js (App Router) route handlers do CSV parsing + persistence, then schedule an AI processing pass (Claude API) via `after()` so the upload response returns immediately. A Postgres database (Supabase) via Prisma stores the Curso > Módulo > Vídeo > Comentário hierarchy. The Sentimento UI polls a status endpoint while processing, then renders a results dashboard (cascading Curso/Módulo filters, period filter, KPI cards, trend chart, ranking, per-module AI summaries, retry banner for failed comments) styled to match the existing internal-panel screenshots (dark navy background, colored-border cards, pill filters).

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 (CSS-first config, no `tailwind.config.js`), Prisma + Supabase Postgres, `@anthropic-ai/sdk` (Claude), `papaparse`, Recharts, Vitest.

## Global Constraints

- Next.js 16 route handler dynamic segments type `params` as `Promise<{...}>` — always `await params`. Confirmed against `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` in this project.
- Tailwind v4 in this project is CSS-first: there is **no** `tailwind.config.ts`. All design tokens are declared in `app/globals.css` inside `@theme inline { ... }`, and Tailwind auto-generates utilities (`bg-*`, `text-*`, `border-*`) from `--color-*` variables.
- `after()` (imported from `next/server`) schedules work to run after a route handler's response is sent — this is how AI processing runs in the background without blocking the upload request. Confirmed against `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/after.md`.
- CSV validation is intentionally minimal per the design spec (`docs/superpowers/specs/2026-07-12-analise-sentimento-design.md`): only an empty-file check. No header validation, no per-row error UI — the export is trusted, standardized platform data.
- No login/auth is implemented in this project — assume the Mestre is already authenticated.
- No individual comment list screen, no automatic alerting on bad videos — both explicitly out of scope per the spec.
- Every module/component name introduced in one task is reused verbatim by later tasks — see each task's **Interfaces** block for the exact names to import.

---

## Task 1: Dependencies & visual design tokens

**Files:**
- Modify: `package.json` (via npm install)
- Modify: `app/globals.css`

**Interfaces:**
- Produces: Tailwind color utilities `bg-background`, `bg-surface`, `text-foreground`, `border-border`, `text-accent`/`border-accent`/`bg-accent`, `text-positivo`/`bg-positivo`, `text-negativo`/`bg-negativo`, `text-neutro`/`bg-neutro` — every later UI task uses these exact class names.

- [ ] **Step 1: Install runtime and dev dependencies**

```bash
cd "C:\Users\Usuario\Desktop\atomize-sentimento"
npm install @prisma/client papaparse recharts @anthropic-ai/sdk
npm install -D prisma @types/papaparse vitest vite-tsconfig-paths
```

- [ ] **Step 2: Replace `app/globals.css` with the Atomize dark theme tokens**

Replace the full file contents with:

```css
@import "tailwindcss";

:root {
  --background: #0b1220;
  --foreground: #e2e8f0;
  --surface: #111a2e;
  --border: #1f2b45;
  --accent: #2dd4bf;
  --positivo: #34d399;
  --negativo: #f87171;
  --neutro: #fbbf24;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-surface: var(--surface);
  --color-border: var(--border);
  --color-accent: var(--accent);
  --color-positivo: var(--positivo);
  --color-negativo: var(--negativo);
  --color-neutro: var(--neutro);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

body {
  background: var(--background);
  color: var(--foreground);
}
```

- [ ] **Step 3: Verify the project still type-checks and lints**

Run: `npx tsc --noEmit`
Expected: no output (exit code 0).

Run: `npm run lint`
Expected: no errors (the default scaffold page/component still exist and are untouched).

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json app/globals.css
git commit -m "Add project dependencies and Atomize dark theme tokens"
```

---

## Task 2: Vitest test runner setup

**Files:**
- Create: `vitest.config.ts`
- Create: `lib/__tests__/smoke.test.ts`
- Modify: `package.json` (add `test` script)

**Interfaces:**
- Produces: `npm test` runs Vitest once (no watch) — every later task's test steps assume this script exists.

- [ ] **Step 1: Create `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
  },
});
```

- [ ] **Step 2: Add the `test` script to `package.json`**

Add this entry to the `"scripts"` object:

```json
"test": "vitest run"
```

- [ ] **Step 3: Write a smoke test**

```ts
// lib/__tests__/smoke.test.ts
import { describe, it, expect } from "vitest";

describe("vitest setup", () => {
  it("runs a basic assertion", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 4: Run the test suite**

Run: `npm test`
Expected: `1 passed` (the smoke test).

- [ ] **Step 5: Commit**

```bash
git add vitest.config.ts lib/__tests__/smoke.test.ts package.json
git commit -m "Set up Vitest test runner"
```

---

## Task 3: Shared types

**Files:**
- Create: `lib/types.ts`

**Interfaces:**
- Produces (used verbatim by every later task): `Sentimento`, `StatusIA`, `ComentarioParseado`, `SentimentStats`, `PontoTendencia`, `ModuloRanking`, `ClassificacaoIA`, `ResumoIA`.

- [ ] **Step 1: Write the types file**

```ts
// lib/types.ts
export type Sentimento = "positivo" | "negativo" | "neutro";
export type StatusIA = "pendente" | "concluido" | "erro";

export interface ComentarioParseado {
  curso: string;
  modulo: string;
  video: string;
  comentario: string;
  data: string;
}

export interface SentimentStats {
  total: number;
  positivo: number;
  negativo: number;
  neutro: number;
  percentPositivo: number;
  percentNegativo: number;
  percentNeutro: number;
}

export interface PontoTendencia {
  data: string;
  positivo: number;
  negativo: number;
  neutro: number;
}

export interface ModuloRanking {
  moduloId: string;
  moduloNome: string;
  cursoNome: string;
  stats: SentimentStats;
}

export interface ClassificacaoIA {
  sentimento: Sentimento;
  score: number;
}

export interface ResumoIA {
  resumoTexto: string;
  temas: string[];
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no output (exit code 0).

- [ ] **Step 3: Commit**

```bash
git add lib/types.ts
git commit -m "Add shared domain types"
```

---

## Task 4: CSV parsing module

**Files:**
- Create: `lib/csv.ts`
- Test: `lib/__tests__/csv.test.ts`

**Interfaces:**
- Consumes: `ComentarioParseado` from `lib/types.ts` (Task 3).
- Produces: `parseComentariosCsv(conteudo: string): ComentarioParseado[]`, `CsvVazioError` (class) — used by the upload route in Task 9.

- [ ] **Step 1: Write the failing tests**

```ts
// lib/__tests__/csv.test.ts
import { describe, it, expect } from "vitest";
import { parseComentariosCsv, CsvVazioError } from "@/lib/csv";

describe("parseComentariosCsv", () => {
  it("faz parse das linhas pulando o cabeçalho por posição", () => {
    const csv =
      "Curso,Módulo,Vídeo,Comentário,Data\n" +
      "Física ONC,Cinemática,Aula 1,Muito boa explicação!,2026-07-01\n" +
      "Física ONC,Cinemática,Aula 2,Faltou exemplo,2026-07-02";

    const resultado = parseComentariosCsv(csv);

    expect(resultado).toEqual([
      {
        curso: "Física ONC",
        modulo: "Cinemática",
        video: "Aula 1",
        comentario: "Muito boa explicação!",
        data: "2026-07-01",
      },
      {
        curso: "Física ONC",
        modulo: "Cinemática",
        video: "Aula 2",
        comentario: "Faltou exemplo",
        data: "2026-07-02",
      },
    ]);
  });

  it("preserva comentários multi-linha entre aspas, vírgulas e emojis", () => {
    const csv =
      'Curso,Módulo,Vídeo,Comentário,Data\n' +
      'Física ONC,Cinemática,Aula 1,"Adorei, muito bom!\nCurtiria mais exemplos 🚀",2026-07-01';

    const resultado = parseComentariosCsv(csv);

    expect(resultado[0].comentario).toBe(
      "Adorei, muito bom!\nCurtiria mais exemplos 🚀"
    );
  });

  it("lança CsvVazioError para arquivo vazio", () => {
    expect(() => parseComentariosCsv("")).toThrow(CsvVazioError);
    expect(() => parseComentariosCsv("   ")).toThrow(CsvVazioError);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- csv.test.ts`
Expected: FAIL — `Cannot find module '@/lib/csv'`.

- [ ] **Step 3: Write the implementation**

```ts
// lib/csv.ts
import Papa from "papaparse";
import type { ComentarioParseado } from "./types";

export class CsvVazioError extends Error {
  constructor() {
    super("O arquivo está vazio.");
    this.name = "CsvVazioError";
  }
}

export function parseComentariosCsv(conteudo: string): ComentarioParseado[] {
  if (conteudo.trim().length === 0) {
    throw new CsvVazioError();
  }

  const resultado = Papa.parse<string[]>(conteudo, {
    skipEmptyLines: true,
  });

  const [, ...linhas] = resultado.data;

  return linhas.map(([curso, modulo, video, comentario, data]) => ({
    curso: curso.trim(),
    modulo: modulo.trim(),
    video: video.trim(),
    comentario: comentario.trim(),
    data: data.trim(),
  }));
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- csv.test.ts`
Expected: `3 passed`.

- [ ] **Step 5: Commit**

```bash
git add lib/csv.ts lib/__tests__/csv.test.ts
git commit -m "Add CSV parsing for comment uploads"
```

---

## Task 5: Aggregation module (KPIs, ranking, trend series)

**Files:**
- Create: `lib/aggregations.ts`
- Test: `lib/__tests__/aggregations.test.ts`

**Interfaces:**
- Consumes: `Sentimento`, `SentimentStats`, `ModuloRanking`, `PontoTendencia` from `lib/types.ts`.
- Produces: `computeSentimentStats(comentarios: { sentimento: Sentimento | null }[]): SentimentStats`, `rankModulos(comentarios: { sentimento: Sentimento | null; moduloId: string; moduloNome: string; cursoNome: string }[]): ModuloRanking[]`, `buildTrendSeries(comentarios: { sentimento: Sentimento | null; data: Date }[]): PontoTendencia[]` — all three are used by the resultados route in Task 12.

- [ ] **Step 1: Write the failing tests**

```ts
// lib/__tests__/aggregations.test.ts
import { describe, it, expect } from "vitest";
import {
  computeSentimentStats,
  rankModulos,
  buildTrendSeries,
} from "@/lib/aggregations";

describe("computeSentimentStats", () => {
  it("calcula totais e percentuais, ignorando comentários não classificados", () => {
    const stats = computeSentimentStats([
      { sentimento: "positivo" },
      { sentimento: "positivo" },
      { sentimento: "negativo" },
      { sentimento: "neutro" },
      { sentimento: null },
    ]);

    expect(stats).toEqual({
      total: 4,
      positivo: 2,
      negativo: 1,
      neutro: 1,
      percentPositivo: 50,
      percentNegativo: 25,
      percentNeutro: 25,
    });
  });

  it("retorna zeros quando não há comentários classificados", () => {
    expect(computeSentimentStats([])).toEqual({
      total: 0,
      positivo: 0,
      negativo: 0,
      neutro: 0,
      percentPositivo: 0,
      percentNegativo: 0,
      percentNeutro: 0,
    });
  });
});

describe("rankModulos", () => {
  it("ordena módulos do pior (mais % negativo) para o melhor", () => {
    const ranking = rankModulos([
      { sentimento: "negativo", moduloId: "m1", moduloNome: "Cinemática", cursoNome: "Física" },
      { sentimento: "negativo", moduloId: "m1", moduloNome: "Cinemática", cursoNome: "Física" },
      { sentimento: "positivo", moduloId: "m2", moduloNome: "Termologia", cursoNome: "Física" },
      { sentimento: "positivo", moduloId: "m2", moduloNome: "Termologia", cursoNome: "Física" },
    ]);

    expect(ranking.map((r) => r.moduloId)).toEqual(["m1", "m2"]);
    expect(ranking[0].stats.percentNegativo).toBe(100);
    expect(ranking[1].stats.percentPositivo).toBe(100);
  });
});

describe("buildTrendSeries", () => {
  it("agrupa por dia e soma cada sentimento", () => {
    const serie = buildTrendSeries([
      { sentimento: "positivo", data: new Date("2026-07-01T10:00:00Z") },
      { sentimento: "negativo", data: new Date("2026-07-01T15:00:00Z") },
      { sentimento: "positivo", data: new Date("2026-07-02T09:00:00Z") },
      { sentimento: null, data: new Date("2026-07-02T09:00:00Z") },
    ]);

    expect(serie).toEqual([
      { data: "2026-07-01", positivo: 1, negativo: 1, neutro: 0 },
      { data: "2026-07-02", positivo: 1, negativo: 0, neutro: 0 },
    ]);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- aggregations.test.ts`
Expected: FAIL — `Cannot find module '@/lib/aggregations'`.

- [ ] **Step 3: Write the implementation**

```ts
// lib/aggregations.ts
import type {
  Sentimento,
  SentimentStats,
  ModuloRanking,
  PontoTendencia,
} from "./types";

export function computeSentimentStats(
  comentarios: { sentimento: Sentimento | null }[]
): SentimentStats {
  const classificados = comentarios.filter(
    (c): c is { sentimento: Sentimento } => c.sentimento !== null
  );
  const total = classificados.length;
  const positivo = classificados.filter((c) => c.sentimento === "positivo").length;
  const negativo = classificados.filter((c) => c.sentimento === "negativo").length;
  const neutro = classificados.filter((c) => c.sentimento === "neutro").length;

  return {
    total,
    positivo,
    negativo,
    neutro,
    percentPositivo: total === 0 ? 0 : Math.round((positivo / total) * 100),
    percentNegativo: total === 0 ? 0 : Math.round((negativo / total) * 100),
    percentNeutro: total === 0 ? 0 : Math.round((neutro / total) * 100),
  };
}

export function rankModulos(
  comentarios: {
    sentimento: Sentimento | null;
    moduloId: string;
    moduloNome: string;
    cursoNome: string;
  }[]
): ModuloRanking[] {
  const porModulo = new Map<string, typeof comentarios>();
  for (const c of comentarios) {
    const lista = porModulo.get(c.moduloId) ?? [];
    lista.push(c);
    porModulo.set(c.moduloId, lista);
  }

  const rankings: ModuloRanking[] = [];
  for (const [moduloId, lista] of porModulo) {
    rankings.push({
      moduloId,
      moduloNome: lista[0].moduloNome,
      cursoNome: lista[0].cursoNome,
      stats: computeSentimentStats(lista),
    });
  }

  rankings.sort((a, b) => b.stats.percentNegativo - a.stats.percentNegativo);
  return rankings;
}

export function buildTrendSeries(
  comentarios: { sentimento: Sentimento | null; data: Date }[]
): PontoTendencia[] {
  const porDia = new Map<string, PontoTendencia>();

  for (const c of comentarios) {
    if (!c.sentimento) continue;
    const chave = c.data.toISOString().slice(0, 10);
    const ponto = porDia.get(chave) ?? {
      data: chave,
      positivo: 0,
      negativo: 0,
      neutro: 0,
    };
    ponto[c.sentimento] += 1;
    porDia.set(chave, ponto);
  }

  return Array.from(porDia.values()).sort((a, b) => a.data.localeCompare(b.data));
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- aggregations.test.ts`
Expected: `4 passed`.

- [ ] **Step 5: Commit**

```bash
git add lib/aggregations.ts lib/__tests__/aggregations.test.ts
git commit -m "Add sentiment aggregation, ranking and trend-series logic"
```

---

## Task 6: Prisma schema, Supabase connection, client singleton

**Files:**
- Create: `prisma/schema.prisma`
- Create: `lib/prisma.ts`
- Create: `.env.example`
- Modify: `.gitignore` (allow committing `.env.example`)

**Interfaces:**
- Produces: `prisma` (singleton `PrismaClient` instance) from `lib/prisma.ts`, and the generated `@prisma/client` models `Curso`, `Modulo`, `Video`, `Comentario`, `ResumoModulo`, `Upload` — used by every route/task from Task 9 onward.

> **Manual prerequisite (human action, not code):** this task requires a real Supabase project. Create one at supabase.com, open Project Settings → Database, copy the connection string, and put it in `.env.local` as `DATABASE_URL`. The coding steps below do not require the database to be reachable except for Step 4 (`prisma migrate dev`) and later manual verification — everything else in this plan is tested against a **mocked** Prisma client and does not touch a live database.

- [ ] **Step 1: Write `prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Curso {
  id      String   @id @default(cuid())
  nome    String   @unique
  modulos Modulo[]
}

model Modulo {
  id       String        @id @default(cuid())
  nome     String
  cursoId  String
  curso    Curso         @relation(fields: [cursoId], references: [id])
  videos   Video[]
  resumo   ResumoModulo?

  @@unique([cursoId, nome])
}

model Video {
  id          String       @id @default(cuid())
  titulo      String
  moduloId    String
  modulo      Modulo       @relation(fields: [moduloId], references: [id])
  comentarios Comentario[]

  @@unique([moduloId, titulo])
}

model Comentario {
  id       String   @id @default(cuid())
  texto    String
  data     DateTime
  sentimento String?
  score    Float?
  statusIA String   @default("pendente")
  videoId  String
  video    Video    @relation(fields: [videoId], references: [id])
  uploadId String
  upload   Upload   @relation(fields: [uploadId], references: [id])
}

model ResumoModulo {
  id          String   @id @default(cuid())
  moduloId    String   @unique
  modulo      Modulo   @relation(fields: [moduloId], references: [id])
  resumoTexto String
  temas       String[]
  geradoEm    DateTime @default(now())
}

model Upload {
  id          String       @id @default(cuid())
  arquivoNome String
  status      String       @default("processando")
  criadoEm    DateTime     @default(now())
  totalLinhas Int
  comentarios Comentario[]
}
```

- [ ] **Step 2: Write `lib/prisma.ts`**

```ts
// lib/prisma.ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

- [ ] **Step 3: Write `.env.example` and allow it past the `.env*` gitignore rule**

```
# .env.example
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"
ANTHROPIC_API_KEY="sk-ant-..."
```

In `.gitignore`, change the env section from:

```
# env files (can opt-in for committing if needed)
.env*
```

to:

```
# env files (can opt-in for committing if needed)
.env*
!.env.example
```

Copy `.env.example` to `.env.local` and fill in the real `DATABASE_URL` (from Supabase) and `ANTHROPIC_API_KEY` — this file stays untracked.

- [ ] **Step 4: Generate the Prisma client and run the first migration**

Run: `npx prisma generate`
Expected: `Generated Prisma Client`.

Run: `npx prisma migrate dev --name init`
Expected: migration applied, tables created in the Supabase database (requires `.env.local` to have a valid `DATABASE_URL`).

- [ ] **Step 5: Verify the project still type-checks**

Run: `npx tsc --noEmit`
Expected: no output (exit code 0).

- [ ] **Step 6: Commit**

```bash
git add prisma/schema.prisma lib/prisma.ts .env.example .gitignore
git commit -m "Add Prisma schema and Supabase client singleton"
```

---

## Task 7: AI wrapper module (Claude API)

**Files:**
- Create: `lib/ai.ts`
- Test: `lib/__tests__/ai.test.ts`

**Interfaces:**
- Consumes: `ClassificacaoIA`, `ResumoIA` from `lib/types.ts`.
- Produces: `classificarSentimento(texto: string): Promise<ClassificacaoIA>`, `resumirModulo(comentarios: string[]): Promise<ResumoIA>` — used by the processing engine in Task 8.

- [ ] **Step 1: Write the failing tests**

```ts
// lib/__tests__/ai.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockCreate = vi.fn();

vi.mock("@anthropic-ai/sdk", () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: { create: mockCreate },
  })),
}));

import { classificarSentimento, resumirModulo } from "@/lib/ai";

describe("classificarSentimento", () => {
  beforeEach(() => vi.clearAllMocks());

  it("faz parse do JSON retornado pela IA", async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: "text", text: '{"sentimento":"positivo","score":0.92}' }],
    });

    const resultado = await classificarSentimento("Adorei a aula!");

    expect(resultado).toEqual({ sentimento: "positivo", score: 0.92 });
  });
});

describe("resumirModulo", () => {
  beforeEach(() => vi.clearAllMocks());

  it("faz parse do resumo e temas retornados pela IA", async () => {
    mockCreate.mockResolvedValue({
      content: [
        {
          type: "text",
          text: '{"resumoTexto":"Alunos gostaram da clareza.","temas":["clareza","ritmo"]}',
        },
      ],
    });

    const resultado = await resumirModulo(["Muito claro", "Rápido demais"]);

    expect(resultado).toEqual({
      resumoTexto: "Alunos gostaram da clareza.",
      temas: ["clareza", "ritmo"],
    });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- ai.test.ts`
Expected: FAIL — `Cannot find module '@/lib/ai'`.

- [ ] **Step 3: Write the implementation**

```ts
// lib/ai.ts
import Anthropic from "@anthropic-ai/sdk";
import type { ClassificacaoIA, ResumoIA } from "./types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function textoDaResposta(content: { type: string; text?: string }[]): string {
  const bloco = content[0];
  if (bloco.type !== "text" || !bloco.text) {
    throw new Error("Resposta inesperada da IA.");
  }
  return bloco.text;
}

export async function classificarSentimento(
  texto: string
): Promise<ClassificacaoIA> {
  const resposta = await anthropic.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 100,
    messages: [
      {
        role: "user",
        content:
          "Classifique o sentimento do comentário de um aluno sobre uma videoaula. " +
          'Responda APENAS em JSON no formato {"sentimento": "positivo"|"negativo"|"neutro", "score": 0 a 1}.\n\n' +
          `Comentário: "${texto}"`,
      },
    ],
  });

  return JSON.parse(textoDaResposta(resposta.content)) as ClassificacaoIA;
}

export async function resumirModulo(comentarios: string[]): Promise<ResumoIA> {
  const listaTexto = comentarios.map((c, i) => `${i + 1}. ${c}`).join("\n");

  const resposta = await anthropic.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 500,
    messages: [
      {
        role: "user",
        content:
          "Aqui estão comentários de alunos sobre um módulo de uma videoaula:\n\n" +
          `${listaTexto}\n\n` +
          'Responda APENAS em JSON no formato {"resumoTexto": "resumo curto de 2-3 frases sobre o que os alunos acharam", "temas": ["tema1", "tema2"]}. ' +
          "Se houver menos de 5 comentários, inclua no resumoTexto um aviso de que há poucos dados para conclusões confiáveis.",
      },
    ],
  });

  return JSON.parse(textoDaResposta(resposta.content)) as ResumoIA;
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- ai.test.ts`
Expected: `2 passed`.

- [ ] **Step 5: Commit**

```bash
git add lib/ai.ts lib/__tests__/ai.test.ts
git commit -m "Add Claude API wrapper for sentiment classification and summaries"
```

---

## Task 8: Processing engine

**Files:**
- Create: `lib/processamento.ts`
- Test: `lib/__tests__/processamento.test.ts`

**Interfaces:**
- Consumes: `prisma` (Task 6), `classificarSentimento`/`resumirModulo` (Task 7).
- Produces: `processarUpload(uploadId: string): Promise<void>` — used by the upload route (Task 9) and the reprocessar route (Task 11).

- [ ] **Step 1: Write the failing tests**

```ts
// lib/__tests__/processamento.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    comentario: { findMany: vi.fn(), update: vi.fn() },
    resumoModulo: { upsert: vi.fn() },
    upload: { update: vi.fn() },
  },
}));

vi.mock("@/lib/ai", () => ({
  classificarSentimento: vi.fn(),
  resumirModulo: vi.fn(),
}));

import { processarUpload } from "@/lib/processamento";
import { prisma } from "@/lib/prisma";
import { classificarSentimento, resumirModulo } from "@/lib/ai";

describe("processarUpload", () => {
  beforeEach(() => vi.clearAllMocks());

  it("classifica comentários pendentes, gera resumo do módulo e marca o upload como concluído", async () => {
    vi.mocked(prisma.comentario.findMany)
      .mockResolvedValueOnce([
        { id: "c1", texto: "Aula ótima!", video: { moduloId: "m1" } },
      ] as never)
      .mockResolvedValueOnce([{ texto: "Aula ótima!" }] as never);

    vi.mocked(classificarSentimento).mockResolvedValue({
      sentimento: "positivo",
      score: 0.9,
    });
    vi.mocked(resumirModulo).mockResolvedValue({
      resumoTexto: "Alunos gostaram.",
      temas: ["clareza"],
    });

    await processarUpload("u1");

    expect(prisma.comentario.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { sentimento: "positivo", score: 0.9, statusIA: "concluido" },
    });
    expect(prisma.resumoModulo.upsert).toHaveBeenCalledWith({
      where: { moduloId: "m1" },
      create: { moduloId: "m1", resumoTexto: "Alunos gostaram.", temas: ["clareza"] },
      update: expect.objectContaining({
        resumoTexto: "Alunos gostaram.",
        temas: ["clareza"],
      }),
    });
    expect(prisma.upload.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { status: "concluido" },
    });
  });

  it("marca o comentário como erro quando a classificação falha, sem interromper o resto", async () => {
    vi.mocked(prisma.comentario.findMany)
      .mockResolvedValueOnce([
        { id: "c1", texto: "texto", video: { moduloId: "m1" } },
      ] as never)
      .mockResolvedValueOnce([] as never);

    vi.mocked(classificarSentimento).mockRejectedValue(new Error("rate limit"));

    await processarUpload("u1");

    expect(prisma.comentario.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { statusIA: "erro" },
    });
    expect(prisma.upload.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { status: "concluido" },
    });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- processamento.test.ts`
Expected: FAIL — `Cannot find module '@/lib/processamento'`.

- [ ] **Step 3: Write the implementation**

```ts
// lib/processamento.ts
import { prisma } from "./prisma";
import { classificarSentimento, resumirModulo } from "./ai";

export async function processarUpload(uploadId: string): Promise<void> {
  const comentariosPendentes = await prisma.comentario.findMany({
    where: { uploadId, statusIA: { in: ["pendente", "erro"] } },
    include: { video: { select: { moduloId: true } } },
  });

  for (const comentario of comentariosPendentes) {
    try {
      const classificacao = await classificarSentimento(comentario.texto);
      await prisma.comentario.update({
        where: { id: comentario.id },
        data: {
          sentimento: classificacao.sentimento,
          score: classificacao.score,
          statusIA: "concluido",
        },
      });
    } catch {
      await prisma.comentario.update({
        where: { id: comentario.id },
        data: { statusIA: "erro" },
      });
    }
  }

  const modulosAfetados = Array.from(
    new Set(comentariosPendentes.map((c) => c.video.moduloId))
  );

  for (const moduloId of modulosAfetados) {
    const comentariosDoModulo = await prisma.comentario.findMany({
      where: { video: { moduloId }, statusIA: "concluido" },
      select: { texto: true },
    });

    if (comentariosDoModulo.length === 0) continue;

    const resumo = await resumirModulo(comentariosDoModulo.map((c) => c.texto));

    await prisma.resumoModulo.upsert({
      where: { moduloId },
      create: { moduloId, resumoTexto: resumo.resumoTexto, temas: resumo.temas },
      update: {
        resumoTexto: resumo.resumoTexto,
        temas: resumo.temas,
        geradoEm: new Date(),
      },
    });
  }

  await prisma.upload.update({
    where: { id: uploadId },
    data: { status: "concluido" },
  });
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- processamento.test.ts`
Expected: `2 passed`.

- [ ] **Step 5: Commit**

```bash
git add lib/processamento.ts lib/__tests__/processamento.test.ts
git commit -m "Add background AI processing engine for uploaded comments"
```

---

## Task 9: Upload API route

**Files:**
- Create: `app/api/sentimento/upload/route.ts`
- Test: `app/api/sentimento/upload/route.test.ts`

**Interfaces:**
- Consumes: `parseComentariosCsv`/`CsvVazioError` (Task 4), `prisma` (Task 6), `processarUpload` (Task 8).
- Produces: `POST /api/sentimento/upload` — multipart form field `arquivo` (File) → `{ uploadId: string }` (200) or `{ erro: string }` (400). Used by the Upload UI in Task 16.

- [ ] **Step 1: Write the failing tests**

```ts
// app/api/sentimento/upload/route.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, after: vi.fn((cb: () => unknown) => cb()) };
});

vi.mock("@/lib/prisma", () => ({
  prisma: {
    upload: { create: vi.fn() },
    curso: { upsert: vi.fn() },
    modulo: { upsert: vi.fn() },
    video: { upsert: vi.fn() },
    comentario: { create: vi.fn() },
  },
}));

vi.mock("@/lib/processamento", () => ({
  processarUpload: vi.fn(),
}));

import { POST } from "@/app/api/sentimento/upload/route";
import { prisma } from "@/lib/prisma";
import { processarUpload } from "@/lib/processamento";
import { NextRequest } from "next/server";

describe("POST /api/sentimento/upload", () => {
  beforeEach(() => vi.clearAllMocks());

  it("salva upload, comentários e dispara o processamento em background", async () => {
    vi.mocked(prisma.upload.create).mockResolvedValue({ id: "u1" } as never);
    vi.mocked(prisma.curso.upsert).mockResolvedValue({ id: "curso1" } as never);
    vi.mocked(prisma.modulo.upsert).mockResolvedValue({ id: "modulo1" } as never);
    vi.mocked(prisma.video.upsert).mockResolvedValue({ id: "video1" } as never);

    const csv =
      "Curso,Módulo,Vídeo,Comentário,Data\n" +
      "Física,Cinemática,Aula 1,Muito boa!,2026-07-01";
    const arquivo = new File([csv], "comentarios.csv", { type: "text/csv" });
    const formData = new FormData();
    formData.set("arquivo", arquivo);

    const request = new NextRequest("http://localhost/api/sentimento/upload", {
      method: "POST",
      body: formData,
    });

    const resposta = await POST(request);
    const json = await resposta.json();

    expect(json).toEqual({ uploadId: "u1" });
    expect(prisma.comentario.create).toHaveBeenCalledOnce();
    expect(processarUpload).toHaveBeenCalledWith("u1");
  });

  it("retorna 400 quando o arquivo está vazio", async () => {
    const arquivo = new File([""], "vazio.csv", { type: "text/csv" });
    const formData = new FormData();
    formData.set("arquivo", arquivo);

    const request = new NextRequest("http://localhost/api/sentimento/upload", {
      method: "POST",
      body: formData,
    });

    const resposta = await POST(request);
    expect(resposta.status).toBe(400);
  });

  it("retorna 400 quando nenhum arquivo é enviado", async () => {
    const request = new NextRequest("http://localhost/api/sentimento/upload", {
      method: "POST",
      body: new FormData(),
    });

    const resposta = await POST(request);
    expect(resposta.status).toBe(400);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- app/api/sentimento/upload/route.test.ts`
Expected: FAIL — `Cannot find module '@/app/api/sentimento/upload/route'`.

- [ ] **Step 3: Write the implementation**

```ts
// app/api/sentimento/upload/route.ts
import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseComentariosCsv, CsvVazioError } from "@/lib/csv";
import { processarUpload } from "@/lib/processamento";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const arquivo = formData.get("arquivo");

  if (!(arquivo instanceof File)) {
    return NextResponse.json({ erro: "Nenhum arquivo enviado." }, { status: 400 });
  }

  const conteudo = await arquivo.text();

  let linhas;
  try {
    linhas = parseComentariosCsv(conteudo);
  } catch (erro) {
    if (erro instanceof CsvVazioError) {
      return NextResponse.json({ erro: erro.message }, { status: 400 });
    }
    throw erro;
  }

  const upload = await prisma.upload.create({
    data: {
      arquivoNome: arquivo.name,
      totalLinhas: linhas.length,
      status: "processando",
    },
  });

  for (const linha of linhas) {
    const curso = await prisma.curso.upsert({
      where: { nome: linha.curso },
      create: { nome: linha.curso },
      update: {},
    });

    const modulo = await prisma.modulo.upsert({
      where: { cursoId_nome: { cursoId: curso.id, nome: linha.modulo } },
      create: { nome: linha.modulo, cursoId: curso.id },
      update: {},
    });

    const video = await prisma.video.upsert({
      where: { moduloId_titulo: { moduloId: modulo.id, titulo: linha.video } },
      create: { titulo: linha.video, moduloId: modulo.id },
      update: {},
    });

    await prisma.comentario.create({
      data: {
        texto: linha.comentario,
        data: new Date(linha.data),
        videoId: video.id,
        uploadId: upload.id,
      },
    });
  }

  after(() => processarUpload(upload.id));

  return NextResponse.json({ uploadId: upload.id });
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- app/api/sentimento/upload/route.test.ts`
Expected: `3 passed`.

- [ ] **Step 5: Commit**

```bash
git add app/api/sentimento/upload/route.ts app/api/sentimento/upload/route.test.ts
git commit -m "Add comment upload API route"
```

---

## Task 10: Status API route

**Files:**
- Create: `app/api/sentimento/status/[uploadId]/route.ts`
- Test: `app/api/sentimento/status/[uploadId]/route.test.ts`

**Interfaces:**
- Consumes: `prisma` (Task 6).
- Produces: `GET /api/sentimento/status/:uploadId` → `{ status: string; totalLinhas: number; totalProcessado: number }` (200) or `{ erro: string }` (404). Used by the processing-status UI in Task 17.

- [ ] **Step 1: Write the failing tests**

```ts
// app/api/sentimento/status/[uploadId]/route.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    upload: { findUnique: vi.fn() },
    comentario: { count: vi.fn() },
  },
}));

import { GET } from "@/app/api/sentimento/status/[uploadId]/route";
import { prisma } from "@/lib/prisma";

describe("GET /api/sentimento/status/:uploadId", () => {
  beforeEach(() => vi.clearAllMocks());

  it("retorna status, total de linhas e total processado", async () => {
    vi.mocked(prisma.upload.findUnique).mockResolvedValue({
      id: "u1",
      status: "processando",
      totalLinhas: 10,
    } as never);
    vi.mocked(prisma.comentario.count).mockResolvedValue(4);

    const resposta = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ uploadId: "u1" }),
    });
    const json = await resposta.json();

    expect(json).toEqual({
      status: "processando",
      totalLinhas: 10,
      totalProcessado: 4,
    });
  });

  it("retorna 404 quando o upload não existe", async () => {
    vi.mocked(prisma.upload.findUnique).mockResolvedValue(null);

    const resposta = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ uploadId: "inexistente" }),
    });

    expect(resposta.status).toBe(404);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- app/api/sentimento/status`
Expected: FAIL — `Cannot find module '@/app/api/sentimento/status/[uploadId]/route'`.

- [ ] **Step 3: Write the implementation**

```ts
// app/api/sentimento/status/[uploadId]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ uploadId: string }> }
) {
  const { uploadId } = await params;

  const upload = await prisma.upload.findUnique({ where: { id: uploadId } });
  if (!upload) {
    return NextResponse.json({ erro: "Upload não encontrado." }, { status: 404 });
  }

  const totalProcessado = await prisma.comentario.count({
    where: { uploadId, statusIA: { in: ["concluido", "erro"] } },
  });

  return NextResponse.json({
    status: upload.status,
    totalLinhas: upload.totalLinhas,
    totalProcessado,
  });
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- app/api/sentimento/status`
Expected: `2 passed`.

- [ ] **Step 5: Commit**

```bash
git add "app/api/sentimento/status/[uploadId]/route.ts" "app/api/sentimento/status/[uploadId]/route.test.ts"
git commit -m "Add upload processing status API route"
```

---

## Task 11: Reprocessar (retry) API route

**Files:**
- Create: `app/api/sentimento/reprocessar/route.ts`
- Test: `app/api/sentimento/reprocessar/route.test.ts`

**Interfaces:**
- Consumes: `processarUpload` (Task 8).
- Produces: `POST /api/sentimento/reprocessar` — body `{ uploadId: string }` → `{ status: "concluido" }`. Used by the "Tentar novamente" button in the results UI (Task 18).

- [ ] **Step 1: Write the failing test**

```ts
// app/api/sentimento/reprocessar/route.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/processamento", () => ({
  processarUpload: vi.fn(),
}));

import { POST } from "@/app/api/sentimento/reprocessar/route";
import { processarUpload } from "@/lib/processamento";

describe("POST /api/sentimento/reprocessar", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reprocessa os comentários com erro do upload informado", async () => {
    vi.mocked(processarUpload).mockResolvedValue(undefined);

    const request = new Request("http://localhost/api/sentimento/reprocessar", {
      method: "POST",
      body: JSON.stringify({ uploadId: "u1" }),
    });

    const resposta = await POST(request);
    const json = await resposta.json();

    expect(processarUpload).toHaveBeenCalledWith("u1");
    expect(json).toEqual({ status: "concluido" });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- app/api/sentimento/reprocessar`
Expected: FAIL — `Cannot find module '@/app/api/sentimento/reprocessar/route'`.

- [ ] **Step 3: Write the implementation**

```ts
// app/api/sentimento/reprocessar/route.ts
import { NextResponse } from "next/server";
import { processarUpload } from "@/lib/processamento";

export async function POST(request: Request) {
  const { uploadId } = (await request.json()) as { uploadId: string };
  await processarUpload(uploadId);
  return NextResponse.json({ status: "concluido" });
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- app/api/sentimento/reprocessar`
Expected: `1 passed`.

- [ ] **Step 5: Commit**

```bash
git add app/api/sentimento/reprocessar/route.ts app/api/sentimento/reprocessar/route.test.ts
git commit -m "Add retry API route for comments that failed AI processing"
```

---

## Task 12: Resultados API route

**Files:**
- Create: `app/api/sentimento/resultados/route.ts`
- Test: `app/api/sentimento/resultados/route.test.ts`

**Interfaces:**
- Consumes: `prisma` (Task 6), `computeSentimentStats`/`rankModulos`/`buildTrendSeries` (Task 5).
- Produces: `GET /api/sentimento/resultados?curso=&modulo=&periodo=` → `{ stats: SentimentStats; ranking: ModuloRanking[]; serie: PontoTendencia[]; resumosPorModulo: Record<string, { resumoTexto: string; temas: string[] } | null>; uploadsComErro: { uploadId: string; arquivoNome: string; totalErros: number }[] }`. Used by the Resultados UI (Task 18).

- [ ] **Step 1: Write the failing test**

```ts
// app/api/sentimento/resultados/route.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    comentario: { findMany: vi.fn() },
  },
}));

import { GET } from "@/app/api/sentimento/resultados/route";
import { prisma } from "@/lib/prisma";

describe("GET /api/sentimento/resultados", () => {
  beforeEach(() => vi.clearAllMocks());

  it("agrega stats, ranking, série de tendência, resumos e uploads com erro", async () => {
    vi.mocked(prisma.comentario.findMany)
      .mockResolvedValueOnce([
        {
          uploadId: "u1",
          sentimento: "positivo",
          data: new Date("2026-07-01T00:00:00Z"),
          video: {
            modulo: {
              id: "m1",
              nome: "Cinemática",
              curso: { nome: "Física" },
              resumo: { resumoTexto: "Foi bem.", temas: ["clareza"] },
            },
          },
        },
      ] as never)
      .mockResolvedValueOnce([
        { uploadId: "u2", upload: { arquivoNome: "comentarios-jun.csv" } },
        { uploadId: "u2", upload: { arquivoNome: "comentarios-jun.csv" } },
      ] as never);

    const request = new Request(
      "http://localhost/api/sentimento/resultados?periodo=todo"
    );
    const resposta = await GET(request);
    const json = await resposta.json();

    expect(json.stats.total).toBe(1);
    expect(json.ranking[0].moduloId).toBe("m1");
    expect(json.serie).toEqual([
      { data: "2026-07-01", positivo: 1, negativo: 0, neutro: 0 },
    ]);
    expect(json.resumosPorModulo.m1).toEqual({
      resumoTexto: "Foi bem.",
      temas: ["clareza"],
    });
    expect(json.uploadsComErro).toEqual([
      { uploadId: "u2", arquivoNome: "comentarios-jun.csv", totalErros: 2 },
    ]);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- app/api/sentimento/resultados`
Expected: FAIL — `Cannot find module '@/app/api/sentimento/resultados/route'`.

- [ ] **Step 3: Write the implementation**

```ts
// app/api/sentimento/resultados/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  computeSentimentStats,
  rankModulos,
  buildTrendSeries,
} from "@/lib/aggregations";
import type { Sentimento } from "@/lib/types";

function dataInicioParaPeriodo(periodo: string): Date | null {
  const agora = new Date();
  if (periodo === "7dias") {
    return new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (periodo === "mes") {
    return new Date(agora.getFullYear(), agora.getMonth(), 1);
  }
  return null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cursoNome = searchParams.get("curso");
  const moduloNome = searchParams.get("modulo");
  const periodo = searchParams.get("periodo") ?? "todo";
  const dataInicio = dataInicioParaPeriodo(periodo);

  const comentarios = await prisma.comentario.findMany({
    where: {
      statusIA: "concluido",
      ...(dataInicio ? { data: { gte: dataInicio } } : {}),
      video: {
        modulo: {
          ...(moduloNome ? { nome: moduloNome } : {}),
          ...(cursoNome ? { curso: { nome: cursoNome } } : {}),
        },
      },
    },
    include: {
      video: { include: { modulo: { include: { curso: true, resumo: true } } } },
    },
  });

  const paraStats = comentarios.map((c) => ({
    sentimento: c.sentimento as Sentimento | null,
  }));

  const paraRanking = comentarios.map((c) => ({
    sentimento: c.sentimento as Sentimento | null,
    moduloId: c.video.modulo.id,
    moduloNome: c.video.modulo.nome,
    cursoNome: c.video.modulo.curso.nome,
  }));

  const paraSerie = comentarios.map((c) => ({
    sentimento: c.sentimento as Sentimento | null,
    data: c.data,
  }));

  const resumosPorModulo: Record<
    string,
    { resumoTexto: string; temas: string[] } | null
  > = {};
  for (const c of comentarios) {
    const modulo = c.video.modulo;
    if (!(modulo.id in resumosPorModulo)) {
      resumosPorModulo[modulo.id] = modulo.resumo
        ? { resumoTexto: modulo.resumo.resumoTexto, temas: modulo.resumo.temas }
        : null;
    }
  }

  const comentariosComErro = await prisma.comentario.findMany({
    where: { statusIA: "erro" },
    include: { upload: true },
  });

  const uploadsComErroMap = new Map<
    string,
    { uploadId: string; arquivoNome: string; totalErros: number }
  >();
  for (const c of comentariosComErro) {
    const atual = uploadsComErroMap.get(c.uploadId) ?? {
      uploadId: c.uploadId,
      arquivoNome: c.upload.arquivoNome,
      totalErros: 0,
    };
    atual.totalErros += 1;
    uploadsComErroMap.set(c.uploadId, atual);
  }

  return NextResponse.json({
    stats: computeSentimentStats(paraStats),
    ranking: rankModulos(paraRanking),
    serie: buildTrendSeries(paraSerie),
    resumosPorModulo,
    uploadsComErro: Array.from(uploadsComErroMap.values()),
  });
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- app/api/sentimento/resultados`
Expected: `1 passed`.

- [ ] **Step 5: Commit**

```bash
git add app/api/sentimento/resultados/route.ts app/api/sentimento/resultados/route.test.ts
git commit -m "Add results API route with filters, ranking, trend, summaries and error retries"
```

---

## Task 13: Filtros API route (cursos e módulos)

**Files:**
- Create: `app/api/sentimento/filtros/route.ts`
- Test: `app/api/sentimento/filtros/route.test.ts`

**Interfaces:**
- Consumes: `prisma` (Task 6).
- Produces: `GET /api/sentimento/filtros` → `{ cursos: { id: string; nome: string; modulos: { id: string; nome: string }[] }[] }`. Used by the cascading Curso/Módulo filter in the Resultados UI (Task 18).

- [ ] **Step 1: Write the failing test**

```ts
// app/api/sentimento/filtros/route.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: { curso: { findMany: vi.fn() } },
}));

import { GET } from "@/app/api/sentimento/filtros/route";
import { prisma } from "@/lib/prisma";

describe("GET /api/sentimento/filtros", () => {
  beforeEach(() => vi.clearAllMocks());

  it("retorna cursos com seus módulos", async () => {
    vi.mocked(prisma.curso.findMany).mockResolvedValue([
      {
        id: "c1",
        nome: "Física",
        modulos: [{ id: "m1", nome: "Cinemática" }],
      },
    ] as never);

    const resposta = await GET();
    const json = await resposta.json();

    expect(json).toEqual({
      cursos: [
        { id: "c1", nome: "Física", modulos: [{ id: "m1", nome: "Cinemática" }] },
      ],
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- app/api/sentimento/filtros`
Expected: FAIL — `Cannot find module '@/app/api/sentimento/filtros/route'`.

- [ ] **Step 3: Write the implementation**

```ts
// app/api/sentimento/filtros/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const cursos = await prisma.curso.findMany({
    include: { modulos: { select: { id: true, nome: true } } },
    orderBy: { nome: "asc" },
  });

  return NextResponse.json({
    cursos: cursos.map((curso) => ({
      id: curso.id,
      nome: curso.nome,
      modulos: curso.modulos,
    })),
  });
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- app/api/sentimento/filtros`
Expected: `1 passed`.

- [ ] **Step 5: Commit**

```bash
git add app/api/sentimento/filtros/route.ts app/api/sentimento/filtros/route.test.ts
git commit -m "Add filtros API route listing cursos and their módulos"
```

---

## Task 14: Painel shell (TopBar, TabNav, layout, placeholder tabs)

**Files:**
- Create: `components/painel/TopBar.tsx`
- Create: `components/painel/TabNav.tsx`
- Create: `app/painel/layout.tsx`
- Create: `app/painel/trabalho/page.tsx`
- Create: `app/painel/dashboard/page.tsx`
- Modify: `app/page.tsx` (redirect to `/painel/sentimento`)

**Interfaces:**
- Produces: `<TopBar />`, `<TabNav />` — reused only within `app/painel/layout.tsx`, not imported elsewhere.

- [ ] **Step 1: Write `components/painel/TopBar.tsx`**

```tsx
// components/painel/TopBar.tsx
export function TopBar() {
  return (
    <header className="flex items-center justify-between border-b border-border px-6 py-3">
      <span className="text-sm text-foreground/70">Atomize · Equipe interna</span>
      <button className="rounded-md border border-border px-3 py-1 text-sm text-foreground/70 hover:border-accent hover:text-accent">
        Sair
      </button>
    </header>
  );
}
```

- [ ] **Step 2: Write `components/painel/TabNav.tsx`**

```tsx
// components/painel/TabNav.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/painel/trabalho", label: "Trabalho" },
  { href: "/painel/dashboard", label: "Dashboard" },
  { href: "/painel/historico", label: "Histórico" },
  { href: "/painel/sentimento", label: "Sentimento" },
];

export function TabNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-2 px-6 pt-4">
      {ABAS.map((aba) => {
        const ativa = pathname.startsWith(aba.href);
        return (
          <Link
            key={aba.href}
            href={aba.href}
            className={
              "rounded-md px-3 py-1.5 text-sm transition-colors " +
              (ativa
                ? "bg-accent/10 text-accent"
                : "text-foreground/60 hover:text-foreground")
            }
          >
            {aba.label}
          </Link>
        );
      })}
    </nav>
  );
}
```

- [ ] **Step 3: Write `app/painel/layout.tsx`**

```tsx
// app/painel/layout.tsx
import { TopBar } from "@/components/painel/TopBar";
import { TabNav } from "@/components/painel/TabNav";

export default function PainelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <TopBar />
      <TabNav />
      <main className="flex-1 px-6 py-6">{children}</main>
    </div>
  );
}
```

- [ ] **Step 4: Write the placeholder Trabalho and Dashboard pages**

```tsx
// app/painel/trabalho/page.tsx
export default function TrabalhoPage() {
  return (
    <p className="text-foreground/60">
      Fora do escopo deste protótipo — reaproveitar a tela real da plataforma.
    </p>
  );
}
```

```tsx
// app/painel/dashboard/page.tsx
export default function DashboardPage() {
  return (
    <p className="text-foreground/60">
      Fora do escopo deste protótipo — reaproveitar a tela real da plataforma.
    </p>
  );
}
```

- [ ] **Step 5: Redirect the root page to `/painel/sentimento`**

Replace the full contents of `app/page.tsx` with:

```tsx
// app/page.tsx
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/painel/sentimento");
}
```

- [ ] **Step 6: Verify with the dev server**

Run (background): `npm run dev`
Run: `curl -s http://localhost:3000/painel/trabalho | grep "Fora do escopo"`
Expected: match found.

Run: `curl -s http://localhost:3000/painel/dashboard | grep "Trabalho"`
Expected: match found (confirms `TabNav` rendered).

Stop the dev server.

- [ ] **Step 7: Commit**

```bash
git add components/painel/TopBar.tsx components/painel/TabNav.tsx app/painel/layout.tsx app/painel/trabalho/page.tsx app/painel/dashboard/page.tsx app/page.tsx
git commit -m "Add internal panel shell with tab navigation"
```

---

## Task 15: Histórico integration

**Files:**
- Create: `app/painel/historico/page.tsx`

**Interfaces:**
- Consumes: `prisma` (Task 6).

- [ ] **Step 1: Write `app/painel/historico/page.tsx`**

```tsx
// app/painel/historico/page.tsx
import { prisma } from "@/lib/prisma";

export default async function HistoricoPage() {
  const uploads = await prisma.upload.findMany({
    orderBy: { criadoEm: "desc" },
  });

  if (uploads.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-foreground/60">
        Sem eventos registados para os filtros atuais no período carregado.
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {uploads.map((upload) => (
        <li
          key={upload.id}
          className="rounded-lg border-l-4 border-accent bg-surface p-4"
        >
          <p className="font-medium">Upload processado — {upload.arquivoNome}</p>
          <p className="text-sm text-foreground/60">
            {upload.totalLinhas} comentários · status: {upload.status} ·{" "}
            {upload.criadoEm.toLocaleString("pt-BR")}
          </p>
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 2: Verify with the dev server**

Run (background): `npm run dev`
Run: `curl -s http://localhost:3000/painel/historico | grep "Sem eventos registados"`
Expected: match found (no uploads exist yet in a fresh database).

Stop the dev server.

- [ ] **Step 3: Commit**

```bash
git add app/painel/historico/page.tsx
git commit -m "List processed uploads in the existing Histórico tab"
```

---

## Task 16: Upload UI

**Files:**
- Create: `components/sentimento/UploadForm.tsx`
- Create: `app/painel/sentimento/upload/page.tsx`

**Interfaces:**
- Produces: `<UploadForm />` (client component) — posts to `POST /api/sentimento/upload` (Task 9) and, on success, navigates to `/painel/sentimento/processando/[uploadId]` (Task 17).

- [ ] **Step 1: Write `components/sentimento/UploadForm.tsx`**

```tsx
// components/sentimento/UploadForm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function UploadForm() {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function handleArquivoSelecionado(evento: React.ChangeEvent<HTMLInputElement>) {
    const selecionado = evento.target.files?.[0] ?? null;
    setArquivo(selecionado);
    setErro(null);
    if (selecionado) {
      const texto = await selecionado.text();
      setPreview(texto.split("\n").slice(0, 4));
    } else {
      setPreview([]);
    }
  }

  async function handleSubmit(evento: React.FormEvent) {
    evento.preventDefault();
    if (!arquivo) return;

    setEnviando(true);
    setErro(null);

    const formData = new FormData();
    formData.set("arquivo", arquivo);

    const resposta = await fetch("/api/sentimento/upload", {
      method: "POST",
      body: formData,
    });
    const json = await resposta.json();

    setEnviando(false);

    if (!resposta.ok) {
      setErro(json.erro ?? "Erro ao enviar o arquivo.");
      return;
    }

    router.push(`/painel/sentimento/processando/${json.uploadId}`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4">
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border p-8 text-center hover:border-accent">
        <span className="text-foreground/70">
          Selecione a planilha (Curso, Módulo, Vídeo, Comentário, Data)
        </span>
        <input
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleArquivoSelecionado}
        />
        {arquivo && <span className="text-sm text-accent">{arquivo.name}</span>}
      </label>

      {preview.length > 0 && (
        <div className="rounded-lg bg-surface p-4 text-sm text-foreground/70">
          <p className="mb-2 font-medium text-foreground">Pré-visualização:</p>
          {preview.map((linha, i) => (
            <p key={i} className="truncate">
              {linha}
            </p>
          ))}
        </div>
      )}

      {erro && <p className="text-negativo">{erro}</p>}

      <button
        type="submit"
        disabled={!arquivo || enviando}
        className="rounded-md bg-accent px-4 py-2 font-medium text-background disabled:opacity-50"
      >
        {enviando ? "Enviando..." : "Processar com IA"}
      </button>
    </form>
  );
}
```

- [ ] **Step 2: Write `app/painel/sentimento/upload/page.tsx`**

```tsx
// app/painel/sentimento/upload/page.tsx
import { UploadForm } from "@/components/sentimento/UploadForm";

export default function UploadPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Enviar planilha de comentários</h1>
      <UploadForm />
    </div>
  );
}
```

- [ ] **Step 3: Verify with the dev server**

Run (background): `npm run dev`
Run: `curl -s http://localhost:3000/painel/sentimento/upload | grep "Enviar planilha"`
Expected: match found.

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add components/sentimento/UploadForm.tsx app/painel/sentimento/upload/page.tsx
git commit -m "Add CSV upload UI for student comments"
```

---

## Task 17: Processing-status UI

**Files:**
- Create: `components/sentimento/ProcessingStatus.tsx`
- Create: `app/painel/sentimento/processando/[uploadId]/page.tsx`

**Interfaces:**
- Consumes: `GET /api/sentimento/status/:uploadId` (Task 10).
- Produces: `<ProcessingStatus uploadId={string} />` (client component) — polls status and navigates to `/painel/sentimento/resultados` once `status === "concluido"`.

- [ ] **Step 1: Write `components/sentimento/ProcessingStatus.tsx`**

```tsx
// components/sentimento/ProcessingStatus.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface StatusResposta {
  status: string;
  totalLinhas: number;
  totalProcessado: number;
}

export function ProcessingStatus({ uploadId }: { uploadId: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<StatusResposta | null>(null);

  useEffect(() => {
    let cancelado = false;

    async function consultar() {
      const resposta = await fetch(`/api/sentimento/status/${uploadId}`);
      const json = (await resposta.json()) as StatusResposta;
      if (cancelado) return;

      setStatus(json);
      if (json.status === "concluido") {
        router.push("/painel/sentimento/resultados");
      }
    }

    consultar();
    const intervalo = setInterval(consultar, 2000);
    return () => {
      cancelado = true;
      clearInterval(intervalo);
    };
  }, [uploadId, router]);

  const progresso = status ? status.totalProcessado / status.totalLinhas : 0;

  return (
    <div className="flex max-w-xl flex-col gap-3">
      <p className="text-foreground/70">Analisando comentários com IA...</p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
        <div
          className="h-full bg-accent transition-all"
          style={{ width: `${Math.round(progresso * 100)}%` }}
        />
      </div>
      {status && (
        <p className="text-sm text-foreground/60">
          {status.totalProcessado} de {status.totalLinhas} comentários processados
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Write `app/painel/sentimento/processando/[uploadId]/page.tsx`**

```tsx
// app/painel/sentimento/processando/[uploadId]/page.tsx
import { ProcessingStatus } from "@/components/sentimento/ProcessingStatus";

export default async function ProcessandoPage({
  params,
}: {
  params: Promise<{ uploadId: string }>;
}) {
  const { uploadId } = await params;
  return <ProcessingStatus uploadId={uploadId} />;
}
```

- [ ] **Step 3: Verify with the dev server**

Run (background): `npm run dev`
Run: `curl -s http://localhost:3000/painel/sentimento/processando/algum-id | grep "Analisando comentários"`
Expected: match found.

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add components/sentimento/ProcessingStatus.tsx "app/painel/sentimento/processando/[uploadId]/page.tsx"
git commit -m "Add processing-status polling UI"
```

---

## Task 18: Resultados UI

**Files:**
- Create: `components/sentimento/FilterBar.tsx`
- Create: `components/sentimento/StatCards.tsx`
- Create: `components/sentimento/TrendChart.tsx`
- Create: `components/sentimento/ModuleRanking.tsx`
- Create: `components/sentimento/ModuleSummaryCard.tsx`
- Create: `components/sentimento/RetryBanner.tsx`
- Create: `app/painel/sentimento/resultados/page.tsx`

**Interfaces:**
- Consumes: `GET /api/sentimento/resultados` (Task 12), `GET /api/sentimento/filtros` (Task 13), `POST /api/sentimento/reprocessar` (Task 11), `SentimentStats`/`ModuloRanking`/`PontoTendencia` (Task 3).
- Produces: the full results dashboard page at `/painel/sentimento/resultados`, including cascading Curso→Módulo filters and a retry banner for failed comments.

- [ ] **Step 1: Write `components/sentimento/FilterBar.tsx`**

```tsx
// components/sentimento/FilterBar.tsx
"use client";

interface Curso {
  id: string;
  nome: string;
  modulos: { id: string; nome: string }[];
}

const PERIODOS = [
  { valor: "7dias", label: "7 dias" },
  { valor: "mes", label: "Este mês" },
  { valor: "todo", label: "Todo o período" },
];

function pillClass(ativo: boolean): string {
  return (
    "rounded-full px-3 py-1 text-sm transition-colors " +
    (ativo
      ? "bg-accent/10 text-accent"
      : "border border-border text-foreground/60 hover:text-foreground")
  );
}

export function FilterBar({
  cursos,
  cursoSelecionado,
  moduloSelecionado,
  periodo,
  onCursoChange,
  onModuloChange,
  onPeriodoChange,
}: {
  cursos: Curso[];
  cursoSelecionado: string | null;
  moduloSelecionado: string | null;
  periodo: string;
  onCursoChange: (cursoNome: string | null) => void;
  onModuloChange: (moduloNome: string | null) => void;
  onPeriodoChange: (periodo: string) => void;
}) {
  const cursoAtivo = cursos.find((c) => c.nome === cursoSelecionado);
  const modulosDisponiveis = cursoAtivo?.modulos ?? [];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => {
            onCursoChange(null);
            onModuloChange(null);
          }}
          className={pillClass(cursoSelecionado === null)}
        >
          Todos os cursos
        </button>
        {cursos.map((curso) => (
          <button
            key={curso.id}
            onClick={() => {
              onCursoChange(curso.nome);
              onModuloChange(null);
            }}
            className={pillClass(cursoSelecionado === curso.nome)}
          >
            {curso.nome}
          </button>
        ))}
      </div>

      {cursoAtivo && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onModuloChange(null)}
            className={pillClass(moduloSelecionado === null)}
          >
            Todos os módulos
          </button>
          {modulosDisponiveis.map((modulo) => (
            <button
              key={modulo.id}
              onClick={() => onModuloChange(modulo.nome)}
              className={pillClass(moduloSelecionado === modulo.nome)}
            >
              {modulo.nome}
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        {PERIODOS.map((p) => (
          <button
            key={p.valor}
            onClick={() => onPeriodoChange(p.valor)}
            className={pillClass(periodo === p.valor)}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Write `components/sentimento/StatCards.tsx`**

```tsx
// components/sentimento/StatCards.tsx
import type { SentimentStats } from "@/lib/types";

export function StatCards({ stats }: { stats: SentimentStats }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-lg border-l-4 border-accent bg-surface p-4">
        <p className="text-sm text-foreground/60">Total de comentários</p>
        <p className="text-2xl font-semibold">{stats.total}</p>
      </div>
      <div className="rounded-lg border-l-4 border-positivo bg-surface p-4">
        <p className="text-sm text-foreground/60">Positivo</p>
        <p className="text-2xl font-semibold text-positivo">
          {stats.percentPositivo}%
        </p>
      </div>
      <div className="rounded-lg border-l-4 border-negativo bg-surface p-4">
        <p className="text-sm text-foreground/60">Negativo</p>
        <p className="text-2xl font-semibold text-negativo">
          {stats.percentNegativo}%
        </p>
      </div>
      <div className="rounded-lg border-l-4 border-neutro bg-surface p-4">
        <p className="text-sm text-foreground/60">Neutro</p>
        <p className="text-2xl font-semibold text-neutro">
          {stats.percentNeutro}%
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Write `components/sentimento/TrendChart.tsx`**

```tsx
// components/sentimento/TrendChart.tsx
"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { PontoTendencia } from "@/lib/types";

export function TrendChart({ serie }: { serie: PontoTendencia[] }) {
  if (serie.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-foreground/60">
        Sem dados para os filtros atuais...
      </div>
    );
  }

  return (
    <div className="h-72 rounded-lg bg-surface p-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={serie}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="data" stroke="var(--foreground)" fontSize={12} />
          <YAxis stroke="var(--foreground)" fontSize={12} />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
            }}
          />
          <Line type="monotone" dataKey="positivo" stroke="var(--positivo)" />
          <Line type="monotone" dataKey="negativo" stroke="var(--negativo)" />
          <Line type="monotone" dataKey="neutro" stroke="var(--neutro)" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 4: Write `components/sentimento/ModuleRanking.tsx`**

```tsx
// components/sentimento/ModuleRanking.tsx
import type { ModuloRanking } from "@/lib/types";

function corDoBadge(percentNegativo: number): string {
  if (percentNegativo >= 50) return "bg-negativo/20 text-negativo";
  if (percentNegativo >= 20) return "bg-neutro/20 text-neutro";
  return "bg-positivo/20 text-positivo";
}

export function ModuleRanking({ ranking }: { ranking: ModuloRanking[] }) {
  if (ranking.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-foreground/60">
        Sem dados para os filtros atuais...
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {ranking.map((item) => (
        <li
          key={item.moduloId}
          className="flex items-center justify-between rounded-lg bg-surface p-3"
        >
          <span>
            {item.cursoNome} — {item.moduloNome}
          </span>
          <span
            className={`rounded-full px-2 py-1 text-sm ${corDoBadge(item.stats.percentNegativo)}`}
          >
            {item.stats.percentNegativo}% negativo
          </span>
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 5: Write `components/sentimento/ModuleSummaryCard.tsx`**

```tsx
// components/sentimento/ModuleSummaryCard.tsx
export function ModuleSummaryCard({
  moduloNome,
  resumo,
}: {
  moduloNome: string;
  resumo: { resumoTexto: string; temas: string[] } | null;
}) {
  return (
    <details className="rounded-lg bg-surface p-4">
      <summary className="cursor-pointer font-medium">{moduloNome}</summary>
      {resumo ? (
        <div className="mt-3 flex flex-col gap-2">
          <p className="text-foreground/80">{resumo.resumoTexto}</p>
          <div className="flex flex-wrap gap-2">
            {resumo.temas.map((tema) => (
              <span
                key={tema}
                className="rounded-full bg-accent/10 px-2 py-1 text-xs text-accent"
              >
                {tema}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-3 text-foreground/60">Resumo ainda não gerado.</p>
      )}
    </details>
  );
}
```

- [ ] **Step 6: Write `components/sentimento/RetryBanner.tsx`**

```tsx
// components/sentimento/RetryBanner.tsx
"use client";

import { useState } from "react";

interface UploadComErro {
  uploadId: string;
  arquivoNome: string;
  totalErros: number;
}

export function RetryBanner({
  uploadsComErro,
}: {
  uploadsComErro: UploadComErro[];
}) {
  const [reprocessando, setReprocessando] = useState<string | null>(null);

  async function tentarNovamente(uploadId: string) {
    setReprocessando(uploadId);
    await fetch("/api/sentimento/reprocessar", {
      method: "POST",
      body: JSON.stringify({ uploadId }),
    });
    setReprocessando(null);
    window.location.reload();
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border-l-4 border-negativo bg-surface p-4">
      {uploadsComErro.map((upload) => (
        <div key={upload.uploadId} className="flex items-center justify-between">
          <span className="text-foreground/80">
            {upload.totalErros} comentário(s) de &quot;{upload.arquivoNome}&quot;
            falharam ao processar.
          </span>
          <button
            onClick={() => tentarNovamente(upload.uploadId)}
            disabled={reprocessando === upload.uploadId}
            className="rounded-md border border-negativo px-3 py-1 text-sm text-negativo hover:bg-negativo/10 disabled:opacity-50"
          >
            {reprocessando === upload.uploadId ? "Tentando..." : "Tentar novamente"}
          </button>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 7: Write `app/painel/sentimento/resultados/page.tsx`**

```tsx
// app/painel/sentimento/resultados/page.tsx
"use client";

import { useEffect, useState } from "react";
import { FilterBar } from "@/components/sentimento/FilterBar";
import { StatCards } from "@/components/sentimento/StatCards";
import { TrendChart } from "@/components/sentimento/TrendChart";
import { ModuleRanking } from "@/components/sentimento/ModuleRanking";
import { ModuleSummaryCard } from "@/components/sentimento/ModuleSummaryCard";
import { RetryBanner } from "@/components/sentimento/RetryBanner";
import type {
  SentimentStats,
  ModuloRanking as ModuloRankingType,
  PontoTendencia,
} from "@/lib/types";

interface Curso {
  id: string;
  nome: string;
  modulos: { id: string; nome: string }[];
}

interface UploadComErro {
  uploadId: string;
  arquivoNome: string;
  totalErros: number;
}

interface ResultadosResposta {
  stats: SentimentStats;
  ranking: ModuloRankingType[];
  serie: PontoTendencia[];
  resumosPorModulo: Record<string, { resumoTexto: string; temas: string[] } | null>;
  uploadsComErro: UploadComErro[];
}

export default function ResultadosPage() {
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [cursoSelecionado, setCursoSelecionado] = useState<string | null>(null);
  const [moduloSelecionado, setModuloSelecionado] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState("todo");
  const [dados, setDados] = useState<ResultadosResposta | null>(null);

  useEffect(() => {
    fetch("/api/sentimento/filtros")
      .then((r) => r.json())
      .then((json: { cursos: Curso[] }) => setCursos(json.cursos));
  }, []);

  useEffect(() => {
    let cancelado = false;

    const params = new URLSearchParams({ periodo });
    if (cursoSelecionado) params.set("curso", cursoSelecionado);
    if (moduloSelecionado) params.set("modulo", moduloSelecionado);

    fetch(`/api/sentimento/resultados?${params.toString()}`)
      .then((r) => r.json())
      .then((json: ResultadosResposta) => {
        if (!cancelado) setDados(json);
      });

    return () => {
      cancelado = true;
    };
  }, [periodo, cursoSelecionado, moduloSelecionado]);

  if (!dados) {
    return <p className="text-foreground/60">Carregando...</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <FilterBar
        cursos={cursos}
        cursoSelecionado={cursoSelecionado}
        moduloSelecionado={moduloSelecionado}
        periodo={periodo}
        onCursoChange={setCursoSelecionado}
        onModuloChange={setModuloSelecionado}
        onPeriodoChange={setPeriodo}
      />
      {dados.uploadsComErro.length > 0 && (
        <RetryBanner uploadsComErro={dados.uploadsComErro} />
      )}
      <StatCards stats={dados.stats} />
      <TrendChart serie={dados.serie} />
      <div>
        <h2 className="mb-3 text-lg font-semibold">Ranking de módulos</h2>
        <ModuleRanking ranking={dados.ranking} />
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold">Resumo por módulo</h2>
        <div className="flex flex-col gap-2">
          {dados.ranking.map((item) => (
            <ModuleSummaryCard
              key={item.moduloId}
              moduloNome={`${item.cursoNome} — ${item.moduloNome}`}
              resumo={dados.resumosPorModulo[item.moduloId] ?? null}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Verify with the dev server**

Run (background): `npm run dev`
Run: `curl -s http://localhost:3000/api/sentimento/resultados?periodo=todo`
Expected: JSON with `stats`, `ranking`, `serie`, `resumosPorModulo`, `uploadsComErro` keys (empty database still returns valid zeroed/empty structures).

Run: `curl -s http://localhost:3000/api/sentimento/filtros`
Expected: `{"cursos":[]}` on a fresh database.

Stop the dev server.

- [ ] **Step 9: Commit**

```bash
git add components/sentimento/FilterBar.tsx components/sentimento/StatCards.tsx components/sentimento/TrendChart.tsx components/sentimento/ModuleRanking.tsx components/sentimento/ModuleSummaryCard.tsx components/sentimento/RetryBanner.tsx app/painel/sentimento/resultados/page.tsx
git commit -m "Add sentiment results dashboard UI with cascading filters and retry banner"
```

---

## Task 19: Sentimento tab entry point (empty state vs. existing data)

**Files:**
- Create: `components/sentimento/EmptyState.tsx`
- Create: `app/painel/sentimento/page.tsx`

**Interfaces:**
- Consumes: `prisma` (Task 6).

- [ ] **Step 1: Write `components/sentimento/EmptyState.tsx`**

```tsx
// components/sentimento/EmptyState.tsx
import Link from "next/link";

export function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border p-12 text-center">
      <p className="text-foreground/60">Nenhum comentário analisado ainda.</p>
      <Link
        href="/painel/sentimento/upload"
        className="rounded-md bg-accent px-4 py-2 font-medium text-background"
      >
        Enviar planilha de comentários
      </Link>
    </div>
  );
}
```

- [ ] **Step 2: Write `app/painel/sentimento/page.tsx`**

```tsx
// app/painel/sentimento/page.tsx
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/sentimento/EmptyState";

export default async function SentimentoPage() {
  const totalUploads = await prisma.upload.count();

  if (totalUploads === 0) {
    return <EmptyState />;
  }

  redirect("/painel/sentimento/resultados");
}
```

- [ ] **Step 3: Verify with the dev server**

Run (background): `npm run dev`
Run: `curl -s http://localhost:3000/painel/sentimento | grep "Nenhum comentário analisado"`
Expected: match found (fresh database has no uploads).

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add components/sentimento/EmptyState.tsx app/painel/sentimento/page.tsx
git commit -m "Add Sentimento tab entry point with empty state"
```

---

## Final verification

- [ ] Run the full test suite: `npm test` — expected: all tests passing (Tasks 4, 5, 7, 8, 9, 10, 11, 12, 13).
- [ ] Run `npx tsc --noEmit` — expected: no output.
- [ ] Manually walk the flow in a browser with a real Supabase `DATABASE_URL` and `ANTHROPIC_API_KEY` configured: upload a small CSV at `/painel/sentimento/upload`, watch `/painel/sentimento/processando/[id]` progress, confirm it lands on `/painel/sentimento/resultados` with real KPIs/chart/ranking/summaries and working Curso/Módulo/período filters, and confirm the upload appears in `/painel/historico`.
