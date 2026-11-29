import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <Logo size={30} />
      <h1 className="heading text-4xl">Essa página não existe</h1>
      <p className="text-muted-foreground">Confira o endereço. Se for uma loja, pode ser que o nome tenha mudado.</p>
      <Button asChild><Link href="/">Ir para o início</Link></Button>
    </main>
  );
}
