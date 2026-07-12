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
