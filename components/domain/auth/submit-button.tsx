"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/primitives/button";

/** Submit that disables itself while the action runs.

    This is the double-submit guard: without it, a slow network invites a
    second click, and the user creates two accounts or sees an error for
    a request that actually succeeded. `useFormStatus` reads the parent
    form's state, so this must stay a child of <form>. */
export function SubmitButton({ children, pendingLabel }: { children: string; pendingLabel: string }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full" aria-live="polite">
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
