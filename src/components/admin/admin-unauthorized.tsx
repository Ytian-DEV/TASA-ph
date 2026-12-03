import Link from "next/link";
import { ShieldX, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AdminUnauthorizedProps {
  reason?: string;
}

export function AdminUnauthorized({
  reason = "This workspace is restricted to accounts with profiles.role = 'admin'.",
}: AdminUnauthorizedProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0D12] px-4">
      <Card className="w-full max-w-md border-white/10 bg-[#13161F]">
        <CardHeader className="space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#B84A4A]/40 bg-[#B84A4A]/15 text-[#E69A9A]">
            <ShieldX className="h-5 w-5" />
          </div>
          <CardTitle className="text-xl">Admin Access Required</CardTitle>
          <CardDescription className="leading-relaxed">
            {reason}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-white/[0.08] bg-[#181C26] p-3 text-xs text-[#9AA3B2]">
            If you are the project administrator, promote your user profile in
            the Supabase SQL Editor:
            <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-[#F3F5F8]">
              {`UPDATE public.profiles\nSET role = 'admin'\nWHERE email = 'your-email@example.com';`}
            </pre>
          </div>
          <Button asChild variant="secondary" className="w-full">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Return to Examinee Dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
