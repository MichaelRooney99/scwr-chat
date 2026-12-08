"use client";

import { useEffect, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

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

  return (
    <p className="text-sm text-muted-foreground">
      Online ({online.length}): {online.join(", ")}
    </p>
  );
}
