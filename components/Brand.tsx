import { ArrowUpRight, ArrowLeft } from "lucide-react";
export function Logo() {
  return (
    <a href="/" className="logo" aria-label="DriveSeal home">
      <img width="183" height="30" className="h-auto w-full" src="/logo.svg" alt="DriveSeal" />
    </a>
  );
}
export function CTA({
  href = "/estimate",
  children = "Get My Estimate",
  className = "",
}: {
  href?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <a className={"btn " + className} href={href}>
      {children}
      <ArrowUpRight strokeWidth={2.3} aria-hidden />
    </a>
  );
}
export function Top({ children }: { children?: React.ReactNode }) {
  return (
    <header className="top">
      <Logo />
      {children ?? (
        <a className="inline-flex items-center gap-2 font-bold text-sm" href="/">
          <ArrowLeft size={18} /> Home
        </a>
      )}
    </header>
  );
}
