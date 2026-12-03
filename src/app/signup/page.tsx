import { Suspense } from "react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { PrcDisclaimer } from "@/components/layout/prc-disclaimer";
import { AuthForm } from "@/components/auth/auth-form";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12]">
      <header className="glass-hud sticky top-0 z-40 border-b border-white/10">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/" />
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <Suspense fallback={null}>
          <AuthForm mode="signup" />
        </Suspense>
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
