import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { missingEnv } from "@/lib/env";
import { getAdmin, safeNext } from "@/lib/session";
import LoginForm from "@/components/admin/LoginForm";
import SetupMessage from "@/components/admin/SetupMessage";
import AdminLoading from "@/components/admin/AdminLoading";

export const metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Login searchParams={searchParams} />
    </Suspense>
  );
}

async function Login({ searchParams }) {
  await connection();
  const missing = missingEnv();
  if (missing.length) return <SetupMessage missing={missing} />;
  const next = safeNext((await searchParams)?.next);
  if (await getAdmin()) redirect(next);
  return <LoginForm next={next} />;
}
