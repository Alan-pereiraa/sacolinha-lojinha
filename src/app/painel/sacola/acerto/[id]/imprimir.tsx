"use client";

import { Button } from "@/components/ui/button";

export function BotaoImprimir() {
  return (
    <Button variant="outline" onClick={() => window.print()}>
      Imprimir
    </Button>
  );
}
