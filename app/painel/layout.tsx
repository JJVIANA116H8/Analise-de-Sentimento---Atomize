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
