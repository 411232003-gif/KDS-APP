"use client";

import { useAuth } from "@/features/auth/auth-context";
import { ProfileView } from "@/features/profile/profile-view";

export default function ProfilePage() {
  const { firebaseUser } = useAuth();
  if (!firebaseUser) return null;
  return <ProfileView uid={firebaseUser.uid} />;
}
