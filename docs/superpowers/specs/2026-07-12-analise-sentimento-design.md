# Análise de Sentimento dos Comentários — Atomize (Painel Interno)

Data: 2026-07-12

## Visão geral

O Atomize é uma plataforma de educação online (foco em preparação para olimpíadas
de conhecimento). Ela já possui um **painel interno** ("Equipe interna") usado
pela coordenação pedagógica, com abas **Trabalho | Dashboard | Histórico**.

Este projeto adiciona uma 4ª aba, **Sentimento**, que permite à coordenação
subir os comentários que os alunos deixam nas videoaulas e obter, via IA, uma
visão do que os alunos têm achado de cada módulo de ensino (sentimento geral,
resumo qualitativo e principais temas/reclamações).

### Papéis

- **Mestre**: usuário admin/coordenação pedagógica, único usuário desta
  funcionalidade. Usa o painel interno.
- **Usuário**: aluno que assiste às aulas e deixa comentários na plataforma
  real do Atomize. Não interage com nada construído aqui — os comentários dele
  chegam apenas via export/upload feito pelo Mestre.

### Fora de escopo (nesta versão)

- Login/autenticação: já existe na plataforma real; este protótipo assume o
  Mestre já autenticado e não implementa telas de login.
- Integração automática com a fonte de comentários (ex: puxar direto de uma
  API de vídeo): a entrada é manual, via upload de planilha/CSV.
- Alertas automáticos (ex: notificar quando um vídeo cair abaixo de um
  limiar de sentimento negativo) — fica para uma próxima iteração.
- Comparação explícita entre módulos além do ranking simples.

## Identidade visual

Referência: prints do painel interno já existente do Atomize — fundo navy
escuro, cards com borda esquerda colorida, filtros em formato "pill", cards de
estatística agrupados por período (Últimos 7 dias / Este mês / Todo o
período), gráfico com abas de intervalo de tempo, estados vazios com borda
tracejada e texto explicativo. A nova aba deve seguir esse mesmo padrão visual
e de interação, não introduzir um estilo novo.

## Arquitetura & stack

- **Next.js (App Router) + TypeScript**, projeto novo e standalone (não há
  acesso ao código real da plataforma; este é um protótipo a ser integrado
  depois pela equipe responsável pelo Atomize).
- **Tailwind CSS**, com tokens de cor extraídos dos prints de referência.
- **Recharts** para o gráfico de tendência de sentimento no tempo.
- **Supabase** (Postgres hospedado) como banco de dados — escolhido em vez de
  SQLite local porque este painel precisa ficar acessível para a equipe, não
  só rodar na máquina local. Também guarda o arquivo CSV original (Storage).
- **Prisma** como ORM, conectado ao Postgres do Supabase.
- **Claude API** (Anthropic) para a classificação de sentimento, resumo
  qualitativo e extração de temas por módulo.
- **papaparse** para parsing de CSV (lida corretamente com campos
  multi-linha entre aspas, vírgulas dentro do texto e emojis/UTF-8).

## Modelo de dados

Hierarquia: **Curso > Módulo > Vídeo-aula > Comentário**.

```
Curso        { id, nome }
Modulo       { id, cursoId, nome }
Video        { id, moduloId, titulo }
Comentario   { id, videoId, texto, data, sentimento, score, statusIA }
ResumoModulo { id, moduloId, resumoTexto, temas: string[], geradoEm }
Upload       { id, arquivoNome, status, criadoEm, totalLinhas }
```

- `Comentario.sentimento`/`score` ficam nulos até a IA processar
  (`statusIA: pendente` → `concluido` | `erro`).
- `ResumoModulo` é recalculado a cada upload que adiciona comentários àquele
  módulo; mantém-se apenas a versão mais recente.
- `Upload` alimenta um evento na aba **Histórico** já existente
  ("Upload processado", com contagem de comentários).

## Ingestão de dados

- CSV/planilha com colunas fixas, nessa ordem, vindas diretamente do export
  da plataforma: **Curso, Módulo, Vídeo, Comentário, Data**.
- Como o dado já é padronizado (gerado pela própria plataforma, não digitado
  à mão), a validação é mínima: apenas verifica se o **arquivo não está
  vazio**. Não há validação de cabeçalho nem tratamento de "linhas
  inválidas" — não é um cenário esperado neste fluxo.
- Parsing via papaparse cobre corretamente comentários com quebras de linha,
  vírgulas e emojis.

## Pipeline de IA & processamento

1. Upload salvo → linhas viram `Comentario` com `statusIA: pendente`.
2. Processamento roda em **background** (route handler assíncrono, não
   trava a tela) — necessário porque o volume de comentários por upload é
   variável e não deve travar a UI em uploads grandes.
3. Para cada módulo com comentários pendentes, chama a Claude API para:
   - Classificar cada comentário (positivo/negativo/neutro + score).
   - Gerar um resumo qualitativo do módulo.
   - Extrair os principais temas/reclamações recorrentes.
4. Tela mostra "Analisando comentários..." com progresso (processados/total)
   enquanto isso roda; o resultado aparece automaticamente ao terminar.
5. **Falha da Claude API** (rate limit, rede): o comentário fica marcado
   `statusIA: erro`; a tela de resultados mostra um botão "Tentar
   novamente" para reprocessar só os comentários com erro — não trava o
   restante do upload.
6. Módulo com poucos comentários (ex: 1–2): a IA ainda classifica, mas o
   resumo/temas exibem aviso de "poucos dados para conclusões confiáveis".

## Telas

### Aba "Sentimento" — estado inicial (sem dados)

Card vazio, estilo consistente com os empty states existentes: "Nenhum
comentário analisado ainda" + botão "Enviar planilha de comentários".

### Tela de Upload

- Área de seleção/drop de arquivo (card com borda tracejada).
- Preview das primeiras linhas + contagem total de linhas antes de enviar.
- Botão "Processar com IA".

### Tela de Resultados (dashboard principal)

- Filtros pill: **Curso → Módulo** (cascata) + período (7 dias / Este mês /
  Todo o período) — mesmo padrão do Dashboard existente.
- 3 cards de estatística (mesmo grid do "Últimos 7 dias / Este mês / Todo o
  período"): total de comentários + % positivo/negativo/neutro.
- Gráfico de tendência de sentimento no tempo (Recharts, mesmas abas de
  período do gráfico existente).
- **Ranking de módulos**: lista do pior para o melhor sentimento, com badge
  colorido (verde/amarelo/vermelho).
- Cards expansíveis por módulo: resumo da IA (texto) + chips com os
  principais temas/reclamações.
- Empty state consistente ("Sem dados para os filtros atuais...") quando o
  filtro não retorna nada.

### Histórico (aba já existente)

Cada upload processado aparece como um novo tipo de evento na lista de
Histórico já existente, sem necessidade de tela nova.

## Testes

- Unitários (Vitest): cálculo de agregações de KPI (%
  positivo/negativo/neutro), lógica de ranking de módulos, parsing de CSV
  (papaparse) com casos de multi-linha/emoji.
- Integração leve: fluxo upload → parsing → gravação no banco, com a
  chamada à Claude API mockada (sem gastar tokens reais nos testes).
- Sem testes end-to-end (Playwright) nesta fase — possível próximo passo se
  o projeto crescer.

## Próximos passos (fora desta versão)

- Alerta automático quando um vídeo/módulo cair abaixo de um limiar de
  sentimento negativo.
- Integração do login real da plataforma.
- Possível integração automática com a fonte de vídeos/comentários,
  substituindo o upload manual.
