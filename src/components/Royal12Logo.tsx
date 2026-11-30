import Image from "next/image";
import Link from "next/link";

interface Royal12LogoProps {
  className?: string;
  variant?: "full" | "icon" | "footer";
  size?: "sm" | "md" | "lg";
}

export default function Royal12Logo({
  className = "",
  variant = "full",
  size = "md",
}: Royal12LogoProps) {
  const sizeClasses = {
    sm: "w-9 h-9",
    md: "w-9 h-9 sm:w-12 sm:h-12",
    lg: "w-14 h-14 sm:w-20 sm:h-20",
  }[size];

  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 sm:gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] rounded-xl min-w-0 ${className}`}
      aria-label="Royal Twelve Limo Home"
    >
      {/* Official Metallic Gold Circular Emblem */}
      <div
        className={`relative ${sizeClasses} flex-shrink-0 rounded-full transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_4px_16px_rgba(212,175,99,0.45)]`}
      >
        <Image
          src="/images/royal12/royal12-logo.png"
          alt="Royal Twelve Limo - Official Emblem"
          fill
          priority
          sizes="(max-width: 768px) 48px, 80px"
          className="object-contain filter brightness-[1.03] contrast-[1.05]"
        />
      </div>

      {variant !== "icon" && (
        <div className="flex flex-col text-left min-w-0">
          <div className="flex items-center gap-1 sm:gap-1.5 whitespace-nowrap">
            <span className="font-display font-black text-[13px] sm:text-lg md:text-xl tracking-wide sm:tracking-wider text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors">
              ROYAL TWELVE
            </span>
            <span className="text-[10px] sm:text-xs md:text-sm font-bold tracking-wider sm:tracking-widest text-[var(--accent-gold)] uppercase border-l border-[var(--accent-gold)]/40 pl-1 sm:pl-1.5">
              Limo
            </span>
          </div>
          <span className="text-[8px] sm:text-[9px] uppercase tracking-[0.14em] sm:tracking-[0.22em] text-[var(--text-secondary)] font-medium group-hover:text-[var(--accent-gold)] transition-colors -mt-0.5 truncate">
            Mississauga • GTA
          </span>
        </div>
      )}
    </Link>
  );
}
