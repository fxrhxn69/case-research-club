"use client";
import { useActionState } from "react";
import { emptyState } from "@/lib/form";
import c from "./account.module.css";
import { removeSaved } from "./actions";

export function RemoveSaved({ id, title }: { id: string; title: string }) {
  const [state, action, pending] = useActionState(removeSaved, emptyState);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button className={c.small} disabled={pending} aria-label={`Remove ${title} from saved items`}>{pending ? "Removing…" : "Remove"}</button>
      <span role="status" className="error">{state.message}</span>
    </form>
  );
}
