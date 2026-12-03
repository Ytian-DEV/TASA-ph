import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, Database, ArrowLeft } from "lucide-react";
import { getAuthenticatedProfile } from "@/lib/auth/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminUnauthorized } from "@/components/admin/admin-unauthorized";
import { BrandLogo } from "@/components/layout/brand-logo";
import { PrcDisclaimer } from "@/components/layout/prc-disclaimer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <AdminUnauthorized reason="Configure Supabase environment variables (.env.local) and sign in with an admin account to access Admin Studio." />
    );
  }

  const { userId, profile } = await getAuthenticatedProfile();

  if (!userId) {
    redirect("/login?next=/admin");
  }

  if (!profile || profile.role !== "admin") {
    return <AdminUnauthorized />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12]">
      <header className="glass-hud sticky top-0 z-40 border-b border-white/10">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <BrandLogo href="/admin" subtitle="Admin Studio" />
            <nav className="flex items-center gap-1" aria-label="Admin Studio">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[#F3F5F8] hover:bg-[#181C26]"
              >
                <FileText className="h-3.5 w-3.5 text-[#A8C6E8]" />
                Authoring &amp; PDFs
              </Link>
              <Link
                href="/admin/questions"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[#9AA3B2] hover:bg-[#181C26] hover:text-[#F3F5F8]"
              >
                <Database className="h-3.5 w-3.5" />
                Question Bank
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="accent" className="hidden sm:inline-flex">
              Admin • {profile.email}
            </Badge>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard">
                <ArrowLeft className="h-3.5 w-3.5" />
                Dashboard
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
