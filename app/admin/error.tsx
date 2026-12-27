"use client";
import Link from "next/link";
export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div className="form" role="alert">
      <h1>That did not work</h1>
      <p>Nothing was changed. You may have been signed out, or the connection may have dropped.</p>
      <div className="actions">
        <button type="button" className="button" onClick={reset}>Try again</button>
        <Link href="/login?next=/admin" className="text-link">Log in again</Link>
      </div>
    </div>
  );
}
