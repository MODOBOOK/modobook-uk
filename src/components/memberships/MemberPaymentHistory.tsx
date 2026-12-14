import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, ChevronUp } from "lucide-react";
import { listMembershipPayments } from "@/lib/memberships.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const gbp = (cents: number) => `£${(cents / 100).toFixed(2)}`;

const LABEL = {
  successful: { text: "Successful", cls: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100" },
  failed: { text: "Failed", cls: "bg-red-100 text-red-800 hover:bg-red-100" },
  pending: { text: "Pending", cls: "bg-amber-100 text-amber-800 hover:bg-amber-100" },
  void: { text: "Cancelled", cls: "bg-muted text-muted-foreground hover:bg-muted" },
} as const;

export function MemberPaymentHistory({ membershipId }: { membershipId: string }) {
  const [open, setOpen] = useState(false);
  const fn = useServerFn(listMembershipPayments);
  const q = useQuery({
    queryKey: ["membership-payments", membershipId],
    queryFn: () => fn({ data: { membershipId } }),
    enabled: open,
  });

  return (
    <div className="w-full border-t pt-3">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={() => setOpen((o) => !o)}>
        {open ? <ChevronUp className="mr-1 h-3.5 w-3.5" /> : <ChevronDown className="mr-1 h-3.5 w-3.5" />}
        {open ? "Hide payments" : "View payments"}
      </Button>
      {open && (
        <div className="mt-2 space-y-1.5">
          {q.isPending && <p className="text-xs text-muted-foreground">Loading payments…</p>}
          {q.isError && <p className="text-xs text-red-700">Couldn't load payments right now.</p>}
          {q.data?.error && <p className="text-xs text-red-700">{q.data.error}</p>}
          {q.data && !q.data.error && q.data.payments.length === 0 && (
            <p className="text-xs text-muted-foreground">No payments yet.</p>
          )}
          {q.data?.payments.map((p) => (
            <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-md bg-muted/40 px-3 py-2 text-sm">
              <span className="min-w-0 truncate">
                {new Date(p.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                {p.receiptUrl && (
                  <a href={p.receiptUrl} target="_blank" rel="noreferrer" className="ml-2 text-xs underline text-muted-foreground">
                    Receipt
                  </a>
                )}
              </span>
              <span className="shrink-0 font-medium">{gbp(p.amountCents)}</span>
              <Badge className={`shrink-0 ${LABEL[p.outcome].cls}`}>{LABEL[p.outcome].text}</Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
