import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm border-y border-rule py-8">
        <p className="board-label">Error 404</p>
        <h1 className="mt-2 font-display text-5xl font-semibold uppercase leading-none tracking-[0.02em] text-foreground">
          Nothing here
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          That link doesn't point to a page in your library.
        </p>
        <Link href="/home">
          <Button variant="signal" className="mt-6 h-12 w-full rounded-[6px] font-mono text-sm uppercase tracking-[0.14em]">
            Back to home
          </Button>
        </Link>
      </div>
    </div>
  );
}
