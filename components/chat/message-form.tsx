"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { SendHorizontal } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sendMessage } from "@/app/protected/actions";
import { displayName } from "./avatar";

// Don't broadcast on every keystroke; once every couple of seconds is plenty.
const SEND_EVERY_MS = 2000;
// If we hear nothing from someone for this long, they've stopped typing.
const TYPING_TIMEOUT_MS = 3000;

type TypingPayload = { email: string };

function SendButton() {
  // useFormStatus reads the state of the <form> this button is inside.
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Send message"
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      <SendHorizontal className="h-4 w-4" />
    </button>
  );
}

function typingLabel(typers: string[]) {
  const names = typers.map(displayName);
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return "Several people are typing…";
}

export function MessageForm({ email }: { email: string }) {
  const [typers, setTypers] = useState<string[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastSent = useRef(0);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const supabase = createClient();
    const pending = timers.current;
    let active = true;

    const removeTyper = (who: string) => {
      clearTimeout(pending.get(who));
      pending.delete(who);
      setTypers((prev) => prev.filter((t) => t !== who));
    };

    supabase.realtime.setAuth().then(() => {
      if (!active) return; // cleaned up while we were waiting
      // Broadcast sends short-lived messages straight to everyone on the
      // channel. Nothing is written to the database. By default you don't
      // receive your own broadcasts, so you never see "you are typing".
      const channel = supabase
        .channel("typing")
        .on("broadcast", { event: "typing" }, ({ payload }) => {
          const who = (payload as TypingPayload).email;
          setTypers((prev) => (prev.includes(who) ? prev : [...prev, who]));
          clearTimeout(pending.get(who));
          pending.set(who, setTimeout(() => removeTyper(who), TYPING_TIMEOUT_MS));
        })
        .on("broadcast", { event: "stop" }, ({ payload }) => {
          removeTyper((payload as TypingPayload).email);
        })
        .subscribe((status) => {
          if (status === "SUBSCRIBED") channelRef.current = channel;
        });
    });

    return () => {
      active = false;
      pending.forEach(clearTimeout);
      pending.clear();
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    };
  }, []);

  function broadcast(event: "typing" | "stop") {
    channelRef.current?.send({
      type: "broadcast",
      event,
      payload: { email } satisfies TypingPayload,
    });
  }

  function handleInput() {
    const now = Date.now();
    if (now - lastSent.current < SEND_EVERY_MS) return;
    lastSent.current = now;
    broadcast("typing");
  }

  async function handleSend(formData: FormData) {
    // Clear our "typing" bubble for everyone as soon as we hit send.
    lastSent.current = 0;
    broadcast("stop");
    await sendMessage(formData);
  }

  return (
    <div className="border-t px-3 pb-3 pt-1 sm:px-4">
      <p className="h-5 px-1 text-xs italic text-muted-foreground" aria-live="polite">
        {typers.length > 0 && typingLabel(typers)}
      </p>
      <form action={handleSend} className="flex items-center gap-2">
        <label htmlFor="content" className="sr-only">
          Message
        </label>
        <input
          id="content"
          name="content"
          required
          maxLength={500}
          autoComplete="off"
          placeholder="Say something..."
          onInput={handleInput}
          className="h-10 min-w-0 flex-1 rounded-full border bg-background px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
        />
        <SendButton />
      </form>
    </div>
  );
}
