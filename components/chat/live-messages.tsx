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

export function LiveMessages({ initial }: { initial: Message[] }) {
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

  return (
    <ul className="flex flex-col gap-2">
      {messages.map((m) => (
        <li key={m.id}>
          <span className="font-semibold">{m.email}:</span> {m.content}
        </li>
      ))}
    </ul>
  );
}
