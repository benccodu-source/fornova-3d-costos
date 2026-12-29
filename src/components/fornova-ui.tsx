import type { ReactNode } from "react";
import { Calculator, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? <p className="label-caps mb-2">{eyebrow}</p> : null}
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({ title, description, children, className, action }: { title?: string; description?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={cn("surface-card rounded-2xl", className)}>
      {title || description || action ? (
        <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {title ? <h2 className="text-sm font-bold">{title}</h2> : null}
            {description ? <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function EmptyState({ title, description, action, icon = "inbox" }: { title: string; description: string; action?: ReactNode; icon?: "inbox" | "calculator" }) {
  const Icon = icon === "calculator" ? Calculator : Inbox;
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-secondary"><Icon className="size-5 text-muted-foreground" /></span>
      <h3 className="font-bold">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const style = status === "pedido" || status === "entregado"
    ? "bg-success/10 text-success"
    : status === "cancelado" ? "bg-destructive/10 text-destructive" : "bg-secondary text-secondary-foreground";
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize", style)}>{status}</span>;
}
