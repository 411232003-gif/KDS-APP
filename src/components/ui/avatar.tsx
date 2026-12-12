import { cn } from "@/lib/utils/cn";
import { initials } from "@/lib/utils/format";

export function Avatar({
  src,
  name,
  size = 40,
  online,
  mood,
  className,
}: {
  src?: string | null;
  name: string;
  size?: number;
  online?: boolean | "online" | "away" | "recent" | "offline" | null;
  mood?: string | null;
  className?: string;
}) {
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          width={size}
          height={size}
          className="h-full w-full rounded-full border-2 border-white object-cover shadow-puffy-sm dark:border-fam-dark"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center rounded-full border-2 border-white font-extrabold text-white shadow-puffy-sm dark:border-fam-dark"
          style={{
            fontSize: size * 0.36,
            background: `linear-gradient(135deg, hsl(${hue(name)},70%,72%), hsl(${hue(name) + 40},65%,62%))`,
          }}
        >
          {initials(name)}
        </div>
      )}
      {online != null && (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-fam-dark",
            online === true || online === "online"
              ? "bg-emerald-400"
              : online === "away" || online === "recent"
                ? "bg-amber-400"
                : "bg-gray-300"
          )}
        />
      )}
      {mood && (
        <span className="absolute -top-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm shadow-puffy-sm dark:bg-fam-dark">
          {mood}
        </span>
      )}
    </div>
  );
}

function hue(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
