import { LogoSacolinha } from "@/components/logo-sacolinha";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NaoEncontrado() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <LogoSacolinha tamanho={30} />
      <h1 className="titulo text-4xl">Essa página não existe</h1>
      <p className="text-muted-foreground">Confira o endereço. Se for uma loja, pode ser que o nome tenha mudado.</p>
      <Button asChild><Link href="/">Ir para o início</Link></Button>
    </main>
  );
}
