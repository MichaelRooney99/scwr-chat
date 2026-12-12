"use client";

import { useEffect, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "./avatar";

const MAX_SHOWN = 4;

export function OnlineUsers({ email }: { email: string }) {
  const [online, setOnline] = useState<string[]>([]);

  useEffect(() => {
    const supabase = createClient();
    let room: RealtimeChannel | null = null;
    let active = true;

    supabase.realtime.setAuth().then(() => {
      if (!active) return; // cleaned up while we were waiting
      const channel = supabase.channel("online", {
        config: { presence: { key: email } },
      });
      room = channel;

      channel
        .on("presence", { event: "sync" }, () => {
          setOnline(Object.keys(channel.presenceState()));
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            await channel.track({ online_at: new Date().toISOString() });
          }
        });
    });

    return () => {
      active = false;
      if (room) supabase.removeChannel(room);
    };
  }, [email]);

  const shown = online.slice(0, MAX_SHOWN);
  const extra = online.length - shown.length;

  return (
    <div
      className="flex items-center gap-2"
      title={online.join(", ")}
      aria-label={`${online.length} online: ${online.join(", ")}`}
    >
      <div className="flex -space-x-2">
        {shown.map((user) => (
          <span key={user} className="rounded-full ring-2 ring-card">
            <Avatar email={user} size="sm" />
          </span>
        ))}
        {extra > 0 && (
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-semibold ring-2 ring-card">
            +{extra}
          </span>
        )}
      </div>
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        {online.length} online
      </span>
    </div>
  );
}
