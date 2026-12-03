"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  ClipboardCheck,
  BookOpen,
  ShieldCheck,
  LogOut,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "./brand-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

interface AppNavbarProps {
  email: string;
  fullName?: string | null;
  role: UserRole;
}

export function AppNavbar({ email, fullName, role }: AppNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/exam/admission", label: "Board Simulation", icon: ClipboardCheck },
    { href: "/exam/practice", label: "Subject Practice", icon: BookOpen },
  ];

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="glass-hud sticky top-0 z-40 border-b border-white/10">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandLogo href="/dashboard" />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {navItems.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-[#181C26] text-[#F3F5F8] border border-white/10"
                      : "text-[#9AA3B2] hover:bg-[#181C26]/70 hover:text-[#F3F5F8]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}

            {role === "admin" ? (
              <Link
                href="/admin"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-[#3B6EA5]/20 text-[#F3F5F8] border border-[#3B6EA5]/40"
                    : "text-[#A8C6E8] hover:bg-[#3B6EA5]/15 hover:text-[#F3F5F8]"
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Studio
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="max-w-[180px] truncate text-xs text-[#9AA3B2]">
              {fullName || email}
            </span>
            <Badge variant={role === "admin" ? "accent" : "muted"}>
              {role === "admin" ? "Admin" : "Examinee"}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Sign out"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>

      {/* Mobile secondary nav */}
      <nav
        className="flex items-center gap-1 overflow-x-auto border-t border-white/[0.06] px-4 py-1.5 md:hidden"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium",
                active
                  ? "bg-[#181C26] text-[#F3F5F8]"
                  : "text-[#9AA3B2] hover:text-[#F3F5F8]"
              )}
            >
              {item.label}
            </Link>
          );
        })}
        {role === "admin" ? (
          <Link
            href="/admin"
            className={cn(
              "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium",
              pathname.startsWith("/admin")
                ? "bg-[#3B6EA5]/20 text-[#F3F5F8]"
                : "text-[#A8C6E8]"
            )}
          >
            Admin Studio
          </Link>
        ) : null}
      </nav>
    </header>
  );
}
