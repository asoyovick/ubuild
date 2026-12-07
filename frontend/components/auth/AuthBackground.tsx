import Image from "next/image";

export function AuthBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <Image
        src="/images/construction-site.jpg"
        alt=""
        fill
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,26,51,0.88)_0%,rgba(10,42,82,0.84)_48%,rgba(6,20,39,0.92)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(245,183,0,0.14),transparent_28%),radial-gradient(circle_at_18%_82%,rgba(24,72,128,0.22),transparent_34%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[rgba(3,8,16,0.65)] to-transparent" />
    </div>
  );
}
