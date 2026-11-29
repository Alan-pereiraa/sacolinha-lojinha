"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function LinkErrorRedirect() {
  const router = useRouter();
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("error_code") || hash.get("error")) {
      const isPasswordReset = /recovery|password/i.test(hash.get("error_description") ?? "");
      router.replace(`/confirmado?situacao=${isPasswordReset ? "senha-expirada" : "expirado"}`);
    }
  }, [router]);
  return null;
}
