interface BrandLogoProps {
  className?: string;
}

export default function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <a
      href="/#top"
      aria-label="Blue Card — înapoi la începutul site-ului"
      title="Înapoi la începutul site-ului"
      className={`inline-flex items-center gap-2.5 font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${className}`}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-800 text-sm font-extrabold tracking-tighter text-white shadow-md shadow-brand-900/30">
        BC
      </span>
      <span className="text-lg tracking-tight">
        Blue<span className="text-gold-500">Card</span>
      </span>
    </a>
  );
}
