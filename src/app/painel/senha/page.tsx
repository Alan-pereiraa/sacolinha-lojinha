import type { Metadata } from "next";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Nova senha" };

export default function PasswordPage() {
  return (
    <>
      <h1 className="heading text-4xl">Criar senha nova</h1>
      <PasswordForm />
    </>
  );
}
