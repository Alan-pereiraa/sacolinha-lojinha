import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

/** Mensagem de erro, sucesso ou informação (Alert do shadcn/ui). */
export function Aviso({ tipo = "info", className, children }: { tipo?: "erro" | "ok" | "info"; className?: string; children: React.ReactNode }) {
  const Icone = tipo === "erro" ? CircleAlert : tipo === "ok" ? CircleCheck : Info;
  return (
    <Alert
      role={tipo === "erro" ? "alert" : "status"}
      variant={tipo === "erro" ? "destructive" : "default"}
      className={cn(
        "px-3.5 py-3",
        tipo === "erro" && "border-destructive/40 bg-destructive/5",
        tipo === "ok" && "border-emerald-600/40 bg-emerald-50 text-emerald-900",
        tipo === "info" && "bg-muted",
        className,
      )}
    >
      <Icone />
      <AlertDescription className="font-medium text-current">{children}</AlertDescription>
    </Alert>
  );
}
