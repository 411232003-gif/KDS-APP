"use client";

import { useParams } from "next/navigation";
import { ChatRoom } from "@/features/messaging/chat-room";

export default function GroupPage() {
  const { groupId } = useParams<{ groupId: string }>();
  return <ChatRoom conversationId={groupId} />;
}
