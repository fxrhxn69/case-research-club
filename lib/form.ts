import type { z } from "zod";
/** Shared shape for useActionState. */
export type FormState = { ok: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string> };
export const emptyState: FormState = { ok: false, message: "" };

/** Validates FormData. On failure returns field errors plus the typed values, so forms never lose input. */
export function parseForm<T extends z.ZodType>(schema: T, data: FormData): { data: z.infer<T> } | { state: FormState } {
  const values = Object.fromEntries([...data].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")));
  const r = schema.safeParse(values);
  if (r.success) return { data: r.data };
  const errors: Record<string, string> = {};
  for (const i of r.error.issues) errors[String(i.path[0] ?? "form")] ??= i.message;
  return { state: { ok: false, message: "Please check the highlighted fields.", errors, values } };
}
