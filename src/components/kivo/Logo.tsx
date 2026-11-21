import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("font-display text-2xl font-semibold tracking-[0.32em]", className)} aria-label="KIVO home">
      KIV<span className="text-gold-gradient">O</span>
    </Link>
  );
}
