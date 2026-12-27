import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap page planned">
      <h1>Page not found</h1>
      <p className="lead">The link may be old or mistyped.</p>
      <Link href="/" className="text-link">Back to the homepage</Link>
    </div>
  );
}
