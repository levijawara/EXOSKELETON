import Link from "next/link";

const links = [
  { href: "/tools/dmca", label: "Overview" },
  { href: "/tools/dmca/creator", label: "Creator" },
  { href: "/tools/dmca/authorization", label: "Authorization" },
  { href: "/tools/dmca/detections", label: "Detections" },
  { href: "/tools/dmca/notices", label: "Notices" },
];

export function DmcaNav({ current }: { current?: string }) {
  return (
    <nav className="mb-8 flex flex-wrap gap-2 border-b border-zinc-200 pb-4 dark:border-zinc-800">
      {links.map((link) => {
        const active =
          current === link.href ||
          (link.href !== "/tools/dmca" && current?.startsWith(link.href));
        return (
          <Link
            key={link.href}
            href={link.href}
            className={[
              "rounded-lg px-3 py-1.5 text-sm font-medium transition",
              active
                ? "bg-zinc-950 text-white dark:bg-zinc-50 dark:text-zinc-950"
                : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900",
            ].join(" ")}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
