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
