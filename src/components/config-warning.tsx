import Link from "next/link";
import { CONFIG_PROBLEMS } from "@/lib/config";

export function ConfigWarning() {
  if (CONFIG_PROBLEMS.length === 0) return null;
  return (
    <div role="alert" className="flex flex-col gap-2 rounded-2xl bg-[#FFF1D6] px-4 py-3 text-sm text-[#5C3A00]">
      <strong>O site ainda não está ligado ao banco de dados.</strong>
      <ul className="list-disc pl-5">
        {CONFIG_PROBLEMS.map((problem) => (
          <li key={problem}>{problem}</li>
        ))}
      </ul>
      <span>
        Corrija na Vercel (Settings → Environment Variables) e faça o Redeploy.{" "}
        <Link href="/status" className="font-bold underline">Ver diagnóstico</Link>
      </span>
    </div>
  );
}
