import type { Metadata } from "next";
import { RequestResetForm } from "@/components/domain/auth/reset-forms";
import { AuthShell, AuthLink } from "@/components/domain/auth/auth-shell";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function RecoverPage() {
  return (
    <AuthShell
      title="Recupera tu acceso"
      subtitle="Te enviamos un enlace para crear una contraseña nueva."
      footer={<AuthLink href="/entrar">Volver a entrar</AuthLink>}
    >
      <RequestResetForm />
    </AuthShell>
  );
}
