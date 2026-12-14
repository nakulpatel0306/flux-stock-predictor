import { Github } from "lucide-react";

const REPO_URL = "https://github.com/nakulpatel0306/flux-stock-predictor";

export const FluxMark = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect width="32" height="32" rx="7" fill="hsl(var(--ink))" />
    <path
      d="M6 21.5 11 17l4 3 5-8 6 3.5"
      fill="none"
      stroke="hsl(var(--paper))"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="26" cy="15.5" r="2.6" fill="hsl(var(--marker))" />
  </svg>
);

const Header = () => {
  return (
    <header className="border-b border-ink/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8">
        <a href={import.meta.env.BASE_URL} className="flex items-center gap-2.5">
          <FluxMark className="h-7 w-7" />
          <span className="font-serif text-[28px] leading-none tracking-tight">flux</span>
        </a>
        <nav className="flex items-center gap-5 text-sm">
          <a href="#method" className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline">
            Method
          </a>
          <a href="#limits" className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline">
            Limits
          </a>
          <a
            href={REPO_URL}
            className="flex items-center gap-1.5 rounded-full border border-ink/80 px-3 py-1 font-medium transition-colors hover:bg-ink hover:text-paper"
          >
            <Github className="h-3.5 w-3.5" />
            Source
          </a>
        </nav>
      </div>
    </header>
  );
};

export default Header;
