import Image from "next/image";

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { px: 32, cls: "w-8 h-8 text-xs" },
  md: { px: 44, cls: "w-11 h-11 text-base" },
  lg: { px: 80, cls: "w-20 h-20 text-3xl" },
} as const;

export default function Avatar({ name, src, size = "md", className = "" }: AvatarProps) {
  const { px, cls } = SIZE_MAP[size];
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={px}
        height={px}
        className={`${cls} rounded-full object-cover border border-primary/30 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${cls} rounded-full bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-primary/30 flex items-center justify-center font-bold text-primary shrink-0 ${className}`}
      aria-label={name}
    >
      {initial}
    </div>
  );
}
