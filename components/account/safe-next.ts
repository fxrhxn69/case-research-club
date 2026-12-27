/** A path on this site to continue to after login. Anything else (`//x`, `/\x`, a full address, odd characters) becomes the dashboard. */
export function safeNext(value: string | string[] | undefined): string {
  const v = Array.isArray(value) ? value[0] : value;
  // Same shape Better Auth accepts for callback addresses, so sign-up never fails on it.
  if (!v || v.length > 500 || !/^\/(?!\/|\\|%2f|%5c)[\w\-.+/@]*(?:\?[\w\-.+/=&%@]*)?$/i.test(v)) return "/dashboard";
  return /^\/(login|reset-password|api)(\/|\?|$)/.test(v) ? "/dashboard" : v;
}
