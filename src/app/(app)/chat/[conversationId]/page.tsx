"use client";

import { useParams } from "next/navigation";
import { ChatRoom } from "@/features/messaging/chat-room";

export default function ConversationPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  return <ChatRoom conversationId={conversationId} />;
}
