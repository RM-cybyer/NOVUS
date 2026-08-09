import type { Metadata } from "next";
import { SignUpForm } from "@/components/domain/auth/sign-up-form";
import { AuthShell, AuthLink } from "@/components/domain/auth/auth-shell";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignUpPage() {
  return (
    <AuthShell
      title="Empieza con Novus"
      subtitle="Tu sistema operativo para la vida, las finanzas y los negocios."
      footer={
        <>
          ¿Ya tienes cuenta? <AuthLink href="/entrar">Entra</AuthLink>
        </>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
