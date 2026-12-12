import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LiveMessages } from "@/components/chat/live-messages";
import { MessageForm } from "@/components/chat/message-form";
import { OnlineUsers } from "@/components/chat/online-users";

// The chat lives in one card: header, scrolling messages, input at the bottom.
// dvh ("dynamic viewport height") accounts for mobile browser toolbars.
// The subtracted amount is the nav (3.5rem) plus the page padding.
const CARD =
  "flex h-[calc(100dvh-5rem)] sm:h-[calc(100dvh-6.5rem)] min-h-[420px] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm";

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

  if (error) {
    return (
      <section className={CARD}>
        <p className="m-auto p-6 text-center text-sm text-destructive">
          Couldn&apos;t load messages: {error.message}
        </p>
      </section>
    );
  }

  return (
    <section className={CARD}>
      <header className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <h1 className="font-semibold">SCWR Chat</h1>
          <p className="truncate text-xs text-muted-foreground">
            Signed in as {email}
          </p>
        </div>
        <OnlineUsers email={email} />
      </header>
      <LiveMessages initial={messages} currentEmail={email} />
      <MessageForm email={email} />
    </section>
  );
}

// Shown while the server checks the session and loads messages:
// grey placeholder bubbles in the same shape as the real chat.
function ChatSkeleton() {
  return (
    <section className={CARD} aria-busy="true" aria-label="Loading chat">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <div className="space-y-2">
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="h-3 w-40 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-7 w-20 animate-pulse rounded-full bg-muted" />
      </header>
      <div className="flex flex-1 flex-col justify-end gap-3 p-4">
        <div className="h-9 w-2/5 animate-pulse rounded-2xl bg-muted" />
        <div className="h-9 w-3/5 animate-pulse rounded-2xl bg-muted" />
        <div className="h-9 w-1/3 animate-pulse self-end rounded-2xl bg-muted" />
        <div className="h-9 w-1/2 animate-pulse rounded-2xl bg-muted" />
      </div>
      <div className="border-t p-3">
        <div className="h-10 animate-pulse rounded-full bg-muted" />
      </div>
    </section>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <Chat />
    </Suspense>
  );
}
