import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LiveMessages } from "@/components/chat/live-messages";
import { OnlineUsers } from "@/components/chat/online-users";
import { sendMessage } from "./actions";

async function Chat() {
  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/auth/login");
  const email = claims.claims.email as string;

  const { data: messages, error } = await supabase
    .from("messages")
    .select("id, created_at, email, content")
    .order("created_at", { ascending: true })
    .limit(50);

  if (error) return <p>Error: {error.message}</p>;

  return (
    <div className="flex flex-col gap-4 w-full max-w-xl">
      <h1 className="font-bold text-2xl">Chat</h1>
      <OnlineUsers email={email} />
      <LiveMessages initial={messages} currentEmail={email} />
      <form action={sendMessage} className="flex gap-2">
        <input
          name="content"
          required
          maxLength={500}
          autoComplete="off"
          placeholder="Say something..."
          className="flex-1 border rounded px-3 py-2 bg-background"
        />
        <button className="border rounded px-4 py-2">Send</button>
      </form>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<p>Loading chat...</p>}>
      <Chat />
    </Suspense>
  );
}
