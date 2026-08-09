import type { Metadata } from "next";
import { SignInForm } from "@/components/domain/auth/sign-in-form";
import { AuthShell, AuthLink } from "@/components/domain/auth/auth-shell";

export const metadata: Metadata = { title: "Entrar" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ siguiente?: string }>;
}) {
  const { siguiente } = await searchParams;

  return (
    <AuthShell
      title="Hola de nuevo"
      subtitle="Entra para retomar donde lo dejaste."
      footer={
        <>
          ¿Todavía no tienes cuenta? <AuthLink href="/crear-cuenta">Crea una</AuthLink>
        </>
      }
    >
      <SignInForm next={siguiente} />
    </AuthShell>
  );
}
