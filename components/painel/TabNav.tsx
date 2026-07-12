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
