import {
  Bell, CalendarDays, Gamepad2, Home, Images, MessageCircleHeart, Settings, UserRound, AudioLines, Building2, WandSparkles,
} from "lucide-react";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

export const NAV_ITEMS: { href: string; key: TranslationKey; icon: typeof Home }[] = [
  { href: "/home", key: "nav.home", icon: Home },
  { href: "/albums", key: "nav.albums", icon: Images },
  { href: "/chat", key: "nav.chat", icon: MessageCircleHeart },
  { href: "/voice", key: "nav.voice", icon: AudioLines },
  { href: "/activities", key: "nav.activities", icon: Gamepad2 },
  { href: "/calendar", key: "nav.calendar", icon: CalendarDays },
  { href: "/notifications", key: "nav.notifications", icon: Bell },
  { href: "/profile", key: "nav.profile", icon: UserRound },
  { href: "/settings", key: "nav.settings", icon: Settings },
  { href: "/editor", key: "nav.editor", icon: WandSparkles },
  { href: "/kelurahan", key: "nav.kelurahan", icon: Building2 },
];
