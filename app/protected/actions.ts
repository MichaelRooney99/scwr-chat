"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function sendMessage(formData: FormData) {
  const content = String(formData.get("content") ?? "").trim();
  if (!content) return;

  const supabase = await createClient();
  const { error } = await supabase.from("messages").insert({ content });
  if (error) console.error("sendMessage failed:", error.message);

  revalidatePath("/protected");
}
