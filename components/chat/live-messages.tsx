"use client";

import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Avatar, displayName } from "./avatar";

export type Message = {
  id: number;
  created_at: string;
  email: string;
  content: string;
};

// Messages from the same person within this window are grouped together,
// so the name, avatar and time only show once per burst.
const GROUP_WINDOW_MS = 5 * 60 * 1000;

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

function startsGroup(message: Message, previous: Message | undefined) {
  if (!previous) return true;
  if (previous.email !== message.email) return true;
  const gap = Date.parse(message.created_at) - Date.parse(previous.created_at);
  return gap > GROUP_WINDOW_MS;
}

export function LiveMessages({
  initial,
  currentEmail,
}: {
  initial: Message[];
  currentEmail: string;
}) {
  const [messages, setMessages] = useState(initial);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);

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

  // Keep the newest message in view: jump there on first load,
  // then glide down whenever a new message arrives.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: hasScrolled.current ? "smooth" : "auto",
    });
    hasScrolled.current = true;
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
        <MessageCircle className="h-10 w-10" aria-hidden="true" />
        <p className="font-medium text-foreground">No messages yet.</p>
        <p className="text-sm">Say hi!</p>
      </div>
    );
  }

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 sm:px-4">
      <ul className="flex flex-col" aria-live="polite">
        {messages.map((m, i) => {
          const mine = m.email === currentEmail;
          const first = startsGroup(m, messages[i - 1]);

          return (
            <li
              key={m.id}
              className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""} ${
                first ? "mt-4 first:mt-0" : "mt-1"
              }`}
            >
              {/* Avatar on the first message of a group; an empty spacer keeps
                  the rest of the group lined up underneath it. */}
              {!mine &&
                (first ? (
                  <Avatar email={m.email} />
                ) : (
                  <span className="w-8 shrink-0" />
                ))}

              <div
                className={`flex max-w-[80%] flex-col gap-1 ${
                  mine ? "items-end" : "items-start"
                }`}
              >
                {first && (
                  <div className="flex items-baseline gap-2 px-1">
                    <span className="text-xs font-semibold">
                      {mine ? "You" : displayName(m.email)}
                    </span>
                    <MessageTime iso={m.created_at} />
                  </div>
                )}
                <p
                  className={`whitespace-pre-wrap break-words rounded-2xl px-3 py-2 ${
                    mine
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : "rounded-bl-sm bg-muted"
                  }`}
                >
                  {m.content}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
