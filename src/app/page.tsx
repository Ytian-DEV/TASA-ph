import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Layers,
  Scale,
  ShieldCheck,
  Calculator,
  FileText,
} from "lucide-react";
import { getActiveBoardOverview } from "@/lib/data/board";
import { formatMinutesAsHours } from "@/lib/constants/agle";
import { BrandLogo } from "@/components/layout/brand-logo";
import { PrcDisclaimer } from "@/components/layout/prc-disclaimer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const { board, subjects } = await getActiveBoardOverview("AGLE");

  const days = [1, 2, 3];

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12] text-[#F3F5F8]">
      {/* Translucent Liquid Glass Top Navbar */}
      <header className="glass-hud sticky top-0 z-40 border-b border-white/10">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/" />
          <div className="flex items-center gap-2.5">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">
                Start Practicing
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 sm:pt-20">
          <div className="max-w-3xl space-y-6">
            <Badge variant="accent">
              Flagship Launch Board • {board.short_name} ({board.legal_basis})
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-[#F3F5F8] sm:text-5xl sm:leading-[1.12]">
              Train for the exact stamina, timing, and grading math of
              Philippine licensure exams.
            </h1>
            <p className="text-base leading-relaxed text-[#9AA3B2] sm:text-lg">
              Tasa is a calm, distraction-free board exam simulator engineered
              to mirror 3-day, 6-subject PRC testing conditions—starting with
              the{" "}
              <span className="text-[#F3F5F8] font-medium">{board.name}</span>{" "}
              on a database-driven Universal PRC Exam Engine.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg">
                <Link href="/signup">
                  Create Examinee Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link href="/login">Sign in to Dashboard</Link>
              </Button>
            </div>
          </div>

          {/* Core AgLE Metrics Bar */}
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Passing General Weighted Avg</CardDescription>
                <CardTitle className="font-mono text-2xl tabular-nums">
                  {Number(board.passing_gwa).toFixed(2)}%
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[#9AA3B2]">
                Requires weighted GWA of at least 75.00% across all six
                subjects.
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Minimum Subject Floor</CardDescription>
                <CardTitle className="font-mono text-2xl tabular-nums">
                  {Number(board.min_subject_floor).toFixed(2)}%
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[#9AA3B2]">
                No individual subject rating may fall below 50.00% under RA
                12215 rules.
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Schedule Structure</CardDescription>
                <CardTitle className="font-mono text-2xl tabular-nums">
                  {board.total_days} Days • {subjects.length} Subjects
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[#9AA3B2]">
                Morning &amp; Afternoon blocks, 100 items and 210 minutes per
                sitting.
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Approved Exam Toolkits</CardDescription>
                <CardTitle className="text-lg">
                  Calculator + Scratchpad
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[#9AA3B2]">
                Board-configured via JSONB rules (`scientific_calculator`,
                `scratchpad`).
              </CardContent>
            </Card>
          </div>
        </section>

        {/* 3-Day 6-Subject Blueprint */}
        <section className="border-t border-white/[0.08] bg-[#0B0D12] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-[#F3F5F8] sm:text-2xl">
                  AgLE / LEA Three-Day Examination Matrix
                </h2>
                <p className="mt-1 text-sm text-[#9AA3B2]">
                  Equal 16.67% weights across all six agriculture disciplines,
                  210 minutes per session block.
                </p>
              </div>
              <Badge variant="muted" className="w-fit font-mono">
                600 Total Items • 21 Hours
              </Badge>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {days.map((day) => {
                const daySubjects = subjects.filter((s) => s.exam_day === day);
                return (
                  <Card key={day} className="flex flex-col">
                    <CardHeader className="border-b border-white/[0.06] pb-4">
                      <div className="flex items-center justify-between">
                        <Badge variant="accent" className="font-mono">
                          Day {day}
                        </Badge>
                        <span className="font-mono text-xs text-[#9AA3B2] tabular-nums">
                          200 items • 7h 00m
                        </span>
                      </div>
                      <CardTitle className="pt-2 text-base">
                        Examination Day {day}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 divide-y divide-white/[0.06] pt-2">
                      {daySubjects.map((subject) => (
                        <div key={subject.id} className="py-4 first:pt-2 last:pb-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-medium text-[#A8C6E8]">
                              {subject.session_block} Block • {subject.code}
                            </span>
                            <span className="font-mono text-xs text-[#9AA3B2] tabular-nums">
                              {Number(subject.weight_percentage).toFixed(2)}%
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-medium text-[#F3F5F8]">
                            {subject.name}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#9AA3B2]">
                            {subject.description}
                          </p>
                          <div className="mt-2 flex items-center gap-4 font-mono text-[11px] text-[#646E80] tabular-nums">
                            <span>{subject.item_count} items</span>
                            <span>
                              {formatMinutesAsHours(subject.duration_minutes)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Architecture & Legal Integrity */}
        <section className="border-t border-white/[0.08] py-16">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <Layers className="mb-2 h-5 w-5 text-[#A8C6E8]" />
                <CardTitle>Universal PRC Exam Engine</CardTitle>
                <CardDescription>
                  Database-configured boards, weights, floors, and toolkits
                  allow instant expansion to LET, PNLE, CE, CPALE, and CLE.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Clock className="mb-2 h-5 w-5 text-[#A8C6E8]" />
                <CardTitle>3.5-Hour Low-Fatigue Surface</CardTitle>
                <CardDescription>
                  Matte obsidian reading cards reduce screen glare during long
                  simulations while Liquid Glass stays strictly on HUD controls.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <ShieldCheck className="mb-2 h-5 w-5 text-[#2E8B6E]" />
                <CardTitle>Multi-Tenant &amp; Copyright Safe</CardTitle>
                <CardDescription>
                  Row-Level Security isolates examinee data and keeps reference
                  PDFs in private storage buckets (RA 8293 &amp; RA 10173).
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6">
            <div className="grid gap-4 rounded-xl border border-white/[0.08] bg-[#13161F] p-6 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#A8C6E8]" />
                <div>
                  <p className="text-sm font-medium">Exact GWA &amp; Floor Math</p>
                  <p className="mt-1 text-xs text-[#9AA3B2]">
                    Identifies passed, failed-GWA, and failed-subject-floor
                    outcomes automatically.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-[#A8C6E8]" />
                <div>
                  <p className="text-sm font-medium">Board-Specific Toolkits</p>
                  <p className="mt-1 text-xs text-[#9AA3B2]">
                    Scientific calculator and scratchpad toggled strictly by
                    board configuration.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#A8C6E8]" />
                <div>
                  <p className="text-sm font-medium">TOS-Aligned Question Studio</p>
                  <p className="mt-1 text-xs text-[#9AA3B2]">
                    Admins author original MCQs side-by-side with private
                    subject reference PDFs.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
