// A small circle with the user's initial. The color comes from their email,
// so the same person always gets the same color, everywhere in the app.

// Full class names (not built from strings) so Tailwind keeps them in the build.
const COLORS = [
  "bg-rose-500",
  "bg-orange-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-teal-500",
  "bg-sky-500",
  "bg-indigo-500",
  "bg-fuchsia-500",
];

function colorFor(email: string) {
  let hash = 0;
  for (const char of email) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

// "mike@example.com" -> "mike"
export function displayName(email: string) {
  return email.split("@")[0];
}

export function Avatar({
  email,
  size = "md",
}: {
  email: string;
  size?: "sm" | "md";
}) {
  const sizeClass = size === "sm" ? "h-7 w-7 text-xs" : "h-8 w-8 text-sm";

  return (
    <span
      title={email}
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase text-white ${sizeClass} ${colorFor(email)}`}
    >
      {email.charAt(0)}
    </span>
  );
}
