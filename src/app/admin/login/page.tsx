import type { Metadata } from "next";
import { LogoHorizontal } from "@/components/brand/Logo";
import { LoginForm } from "@/components/admin/LoginForm";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-4 py-12">
      <div className="w-full max-w-md">
        <LogoHorizontal className="mx-auto h-12 w-auto" />
        <div className="mt-8 rounded-2xl border border-line bg-white p-8 shadow-card">
          <h1 className="text-xl font-bold">Team sign in</h1>
          <p className="mb-6 mt-1 text-sm text-muted">For authorised InfoUnions team members only.</p>
          {isSupabaseConfigured() ? (
            <LoginForm />
          ) : (
            <p className="rounded-lg bg-brand-tint p-4 text-sm text-ink">
              The admin dashboard needs Supabase to be connected first. Follow <strong>docs/SETUP.md</strong> to add your keys and create the first administrator.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
