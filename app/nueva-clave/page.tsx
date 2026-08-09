import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/domain/auth/reset-forms";
import { AuthShell } from "@/components/domain/auth/auth-shell";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default function NewPasswordPage() {
  return (
    <AuthShell
      title="Elige una contraseña nueva"
      subtitle="Después de guardarla entrarás directo a Novus."
    >
      <NewPasswordForm />
    </AuthShell>
  );
}
