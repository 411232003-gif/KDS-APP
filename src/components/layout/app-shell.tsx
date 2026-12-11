"use client";

import { useAuth } from "@/features/auth/auth-context";
import { missingFirebaseVars } from "@/lib/env";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Sidebar } from "./sidebar";
import { BottomNav } from "./bottom-nav";
import { TopBar } from "./top-bar";
import { SetupBanner } from "@/components/ui/setup-banner";
import { AssistantChat } from "@/features/assistant/assistant-chat";

const FULLSCREEN_PREFIXES = ["/chat/", "/voice/"];

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-20 w-20 animate-float items-center justify-center rounded-4xl bg-gradient-to-br from-fam-pink to-fam-purple text-4xl shadow-puffy">
          💗
        </div>
        <p className="animate-pulse text-sm font-bold text-muted-foreground">Famora…</p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile, loading, configured } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!configured || loading) return;
    if (!firebaseUser) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (!profile || !profile.onboardingComplete) {
      if (pathname !== "/onboarding") router.replace("/onboarding");
    }
  }, [configured, loading, firebaseUser, profile, pathname, router]);

  if (!configured) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg items-center p-6">
        <SetupBanner missing={missingFirebaseVars()} />
      </div>
    );
  }
  if (loading || !firebaseUser || !profile?.onboardingComplete) return <Splash />;

  const fullscreen = FULLSCREEN_PREFIXES.some((p) => pathname.startsWith(p));

  if (fullscreen) {
    return <main className="min-h-dvh">{children}</main>;
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-4 md:px-8 md:pb-10">
          {children}
        </main>
        <AssistantChat />
        <BottomNav />
      </div>
    </div>
  );
}
