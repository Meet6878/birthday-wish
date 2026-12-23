// The first visit: one calm picture and two ways to begin.
import CreateWishButton from "@/components/admin/CreateWishButton";

export default function EmptyState() {
  return (
    <section className="card grid justify-items-center gap-4 px-6 py-10 text-center" aria-labelledby="empty-title">
      <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r="46" fill="#1b2b4b" />
        <circle cx="48" cy="96" r="30" fill="#f3b98d" />
        <circle cx="30" cy="26" r="2" fill="#fff6e0" />
        <circle cx="66" cy="20" r="1.5" fill="#fff6e0" />
        <circle cx="72" cy="40" r="2" fill="#fff6e0" />
        <path d="M40 30a12 12 0 1 0 14 14 10 10 0 0 1-14-14Z" fill="#fff6e0" />
      </svg>
      <h2 id="empty-title" className="text-2xl">
        Your first night starts here
      </h2>
      <p className="max-w-md text-[var(--admin-muted)]">
        Start from the sample to see the whole story at once, then swap in her name, your photos and your words. Or begin with a blank page.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <CreateWishButton sample className="btn btn-primary">
          Start from sample
        </CreateWishButton>
        <CreateWishButton>Blank wish</CreateWishButton>
      </div>
    </section>
  );
}
