export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <img
      src="/logo.png"
      alt="Droplet"
      className={`object-contain ${className}`}
    />
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 text-foreground ${className}`}>
      <Logo className="h-7 w-7" />
      <span className="font-serif text-2xl font-bold tracking-tight">Droplet</span>
    </div>
  );
}
