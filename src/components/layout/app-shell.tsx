"use client";

import { useAuth } from "@/features/auth/auth-context";
import { missingFirebaseVars } from "@/lib/env";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Sidebar } from "./sidebar";
import { BottomNav } from "./bottom-nav";
import { TopBar } from "./top-bar";
import { NotificationPopups } from "./notification-popups";
import { PushSetup } from "./push-setup";
import { SetupBanner } from "@/components/ui/setup-banner";
import { AssistantChat } from "@/features/assistant/assistant-chat";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

const FULLSCREEN_PREFIXES = ["/chat/", "/groups/", "/voice/"];

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <img
          src="/icons/icon-192.png"
          alt="Dursel Official"
          className="h-20 w-20 animate-float rounded-4xl shadow-puffy"
        />
        <p className="animate-pulse text-sm font-bold text-muted-foreground">Dursel Official…</p>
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
  const parent = pathname.startsWith("/albums/") ? "/albums"
    : pathname.startsWith("/profile/") ? "/profile"
    : pathname.startsWith("/groups/") || pathname.startsWith("/chat/") ? "/chat"
    : pathname.startsWith("/voice/") ? "/voice"
    : "/home";

  if (fullscreen) {
    return <main className="min-h-dvh">{children}</main>;
  }

  return (
    <div className="flex min-h-dvh min-w-0">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <NotificationPopups />
        <PushSetup />
        <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 px-3 pb-36 pt-4 sm:px-5 md:px-6 md:pb-10 xl:px-8">
          {pathname !== "/home" && !pathname.startsWith("/albums/") && (
            <Link href={parent} className="btn-soft mb-4 max-w-full px-4 py-2 text-xs shadow-puffy-sm" aria-label="Kembali">
              <ArrowLeft className="h-4 w-4 shrink-0" /> Kembali
            </Link>
          )}
          {children}
        </main>
        <AssistantChat />
        <BottomNav />
      </div>
    </div>
  );
}
