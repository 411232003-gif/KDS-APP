"use client";

import { useParams } from "next/navigation";
import { ProfileView } from "@/features/profile/profile-view";

export default function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  return <ProfileView uid={userId} />;
}
