"use client";

import { useEffect, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export type Message = {
  id: number;
  created_at: string;
  email: string;
  content: string;
};

// Formats the timestamp in the *viewer's* time zone, e.g. "2:41 PM".
// It waits until the component is running in the browser: on Vercel the
// server renders in UTC, so formatting during server rendering would show
// the wrong hour and cause a hydration mismatch.
function MessageTime({ iso }: { iso: string }) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    setLabel(
      new Date(iso).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
    );
  }, [iso]);

  return (
    <time dateTime={iso} className="text-xs text-muted-foreground">
      {label}
    </time>
  );
}

export function LiveMessages({
  initial,
  currentEmail,
}: {
  initial: Message[];
  currentEmail: string;
}) {
  const [messages, setMessages] = useState(initial);

  useEffect(() => {
    const supabase = createClient();
    let channel: RealtimeChannel | null = null;
    let active = true;

    // Make sure Realtime knows who's signed in before subscribing.
    supabase.realtime.setAuth().then(() => {
      if (!active) return; // cleaned up while we were waiting
      channel = supabase
        .channel("messages")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages" },
          (payload) => {
            const message = payload.new as Message;
            setMessages((prev) =>
              prev.some((m) => m.id === message.id) ? prev : [...prev, message],
            );
          },
        )
        .subscribe((status) => console.log("realtime:", status));
    });

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  if (messages.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No messages yet. Say hi!
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {messages.map((m) => {
        const mine = m.email === currentEmail;
        return (
          <li
            key={m.id}
            className={`flex flex-col gap-1 ${mine ? "items-end" : "items-start"}`}
          >
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-semibold">
                {mine ? "You" : m.email}
              </span>
              <MessageTime iso={m.created_at} />
            </div>
            <p
              className={`max-w-[80%] rounded-2xl px-3 py-2 break-words ${
                mine
                  ? "bg-primary text-primary-foreground rounded-br-sm"
                  : "bg-muted rounded-bl-sm"
              }`}
            >
              {m.content}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
