import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { Skeleton } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-10 h-[420px] w-full max-w-4xl rounded-3xl" />}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
