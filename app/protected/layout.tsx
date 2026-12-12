import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { hasEnvVars } from "@/lib/utils";
import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col">
      <nav className="flex h-14 w-full shrink-0 justify-center border-b border-b-foreground/10">
        <div className="flex w-full max-w-5xl items-center justify-between gap-3 px-3 text-sm sm:px-5">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <MessagesSquare className="h-5 w-5" aria-hidden="true" />
            SCWR Chat
          </Link>
          <div className="flex items-center gap-2">
            {!hasEnvVars ? (
              <EnvVarWarning />
            ) : (
              <Suspense>
                <AuthButton />
              </Suspense>
            )}
            <ThemeSwitcher />
          </div>
        </div>
      </nav>
      <div className="flex w-full flex-1 justify-center p-3 sm:p-6">
        {children}
      </div>
    </main>
  );
}
