"use client";
// Every wish with its status and actions. Each action is a server action that
// checks the session itself; a signed-out answer sends her to the login page.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteWish, duplicateWish, unpublishWish } from "@/actions/wishes";
import AdminHeader from "@/components/admin/AdminHeader";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import CreateWishButton from "@/components/admin/CreateWishButton";
import EmptyState from "@/components/admin/EmptyState";
import WishCard from "@/components/admin/WishCard";
import { useToast } from "@/components/admin/useToast";

export default function Dashboard({ wishes, siteUrl }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(null); // { kind: 'delete' | 'unpublish', wish }
  const [toast, showToast] = useToast();

  const run = (action, onOk) =>
    startTransition(async () => {
      let result;
      try {
        result = await action();
      } catch {
        showToast("That didn't work. Check your connection and try again.");
        return;
      }
      if (result?.error === "signed-out") return router.push("/admin/login?next=/admin");
      if (!result?.ok) return showToast("That didn't work. Try again.");
      onOk?.(result);
    });

  const duplicate = (wish) => run(() => duplicateWish(wish.id), () => (showToast("Copied. The copy is a draft."), router.refresh()));
  const confirmed = () => {
    const { kind, wish } = confirm;
    run(
      () => (kind === "delete" ? deleteWish(wish.id) : unpublishWish(wish.id)),
      () => {
        setConfirm(null);
        showToast(kind === "delete" ? "Deleted, with its photos and music." : "Unpublished. The link now shows “not found”.");
        router.refresh();
      },
    );
  };
  const who = confirm?.wish.name ? `the wish for ${confirm.wish.name}` : "this wish";

  return (
    <div className="admin-page">
      <AdminHeader />
      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-3xl sm:text-4xl">Your wishes</h1>
          {wishes.length ? (
            <div className="flex flex-wrap gap-2">
              <CreateWishButton sample>Start from sample</CreateWishButton>
              <CreateWishButton className="btn btn-primary">New wish</CreateWishButton>
            </div>
          ) : null}
        </div>
        {wishes.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2" aria-label="Wishes">
            {wishes.map((wish) => (
              <WishCard
                key={wish.id}
                wish={wish}
                siteUrl={siteUrl}
                busy={pending}
                onToast={showToast}
                onDuplicate={() => duplicate(wish)}
                onUnpublish={() => setConfirm({ kind: "unpublish", wish })}
                onDelete={() => setConfirm({ kind: "delete", wish })}
              />
            ))}
          </ul>
        )}
      </main>
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.kind === "delete" ? "Delete this wish?" : "Unpublish this wish?"}
        confirmLabel={confirm?.kind === "delete" ? "Delete for good" : "Unpublish"}
        danger={confirm?.kind === "delete"}
        busy={pending}
        onConfirm={confirmed}
        onCancel={() => setConfirm(null)}
      >
        {confirm?.kind === "delete" ? (
          <p>
            {`This deletes ${who}, with all its photos and music. The link stops working. This can't be undone.`}
          </p>
        ) : (
          <p>{`The link for ${who} will show “not found” until you publish again. Your edits stay here.`}</p>
        )}
      </ConfirmDialog>
      {toast}
    </div>
  );
}
