import Link from "next/link";
import { logout } from "@/actions/auth";

// The bar at the top of every signed-in admin page. `children` sit in the middle
// (the editor puts its save state there).
export default function AdminHeader({ children, back = false }) {
  return (
    <header className="admin-header">
      {back ? (
        <Link href="/admin" className="btn btn-quiet btn-small" aria-label="Back to your wishes">
          ← <span className="max-sm:sr-only">Wishes</span>
        </Link>
      ) : (
        <Link href="/admin" className="admin-brand">
          Midnight to Sunrise
        </Link>
      )}
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
      <Link href="/admin/account" className="btn btn-quiet btn-small max-sm:hidden">
        Account
      </Link>
      <form action={logout}>
        <button type="submit" className="btn btn-quiet btn-small">
          Sign out
        </button>
      </form>
    </header>
  );
}
