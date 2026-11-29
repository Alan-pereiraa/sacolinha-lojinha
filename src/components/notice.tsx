import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

export function Notice({ kind = "info", className, children }: { kind?: "error" | "success" | "info"; className?: string; children: React.ReactNode }) {
  const Icon = kind === "error" ? CircleAlert : kind === "success" ? CircleCheck : Info;
  return (
    <Alert
      role={kind === "error" ? "alert" : "status"}
      variant={kind === "error" ? "destructive" : "default"}
      className={cn(
        "px-3.5 py-3",
        kind === "error" && "border-destructive/40 bg-destructive/5",
        kind === "success" && "border-emerald-600/40 bg-emerald-50 text-emerald-900",
        kind === "info" && "bg-muted",
        className,
      )}
    >
      <Icon />
      <AlertDescription className="font-medium text-current">{children}</AlertDescription>
    </Alert>
  );
}
