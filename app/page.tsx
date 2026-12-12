import { redirect } from "next/navigation";

// The home page goes straight to the chat. If you're not signed in,
// the chat page sends you on to the login page.
export default function Home() {
  redirect("/protected");
}
