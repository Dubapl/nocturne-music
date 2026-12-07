import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { Skeleton } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-10 h-[460px] w-full max-w-4xl rounded-3xl" />}>
      <AuthForm mode="register" />
    </Suspense>
  );
}
