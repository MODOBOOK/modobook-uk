import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, ChevronUp } from "lucide-react";
import { listMembershipPayments, listMemberCreditLedger } from "@/lib/memberships.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const gbp = (cents: number) => `£${(cents / 100).toFixed(2)}`;

const LABEL = {
  successful: { text: "Successful", cls: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100" },
  failed: { text: "Failed", cls: "bg-red-100 text-red-800 hover:bg-red-100" },
  pending: { text: "Pending", cls: "bg-amber-100 text-amber-800 hover:bg-amber-100" },
  void: { text: "Cancelled", cls: "bg-muted text-muted-foreground hover:bg-muted" },
} as const;

const REASON: Record<string, string> = {
  membership_credit: "Monthly top-up",
  membership_spend: "Used on booking",
  membership_adjustment: "Clinic adjustment",
  clinic_adjustment: "Clinic adjustment",
};

export function MemberPaymentHistory({ membershipId, patientUserId }: { membershipId: string; patientUserId: string }) {
  const [open, setOpen] = useState(false);
  const fn = useServerFn(listMembershipPayments);
  const q = useQuery({
    queryKey: ["membership-payments", membershipId],
    queryFn: () => fn({ data: { membershipId } }),
    enabled: open,
  });
  const creditFn = useServerFn(listMemberCreditLedger);
  const c = useQuery({
    queryKey: ["membership-credit", patientUserId],
    queryFn: () => creditFn({ data: { patientUserId } }),
  });

  return (
    <div className="w-full border-t pt-3">
      <div className="mb-1 text-sm">
        Balance: <span className="font-semibold">{c.data ? gbp(c.data.balanceCents) : "…"}</span>
      </div>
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
          <div className="pt-3 text-xs font-semibold text-muted-foreground">Credit history</div>
          {c.data && c.data.entries.length === 0 && <p className="text-xs text-muted-foreground">No credit movements yet.</p>}
          {c.data?.entries.map((e) => (
            <div key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md bg-muted/40 px-3 py-2 text-sm">
              <span className="min-w-0 truncate">
                {new Date(e.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                {" · "}{(e.reason && REASON[e.reason]) || e.note || "Credit"}
              </span>
              <span className={`shrink-0 font-medium ${e.delta_pennies < 0 ? "text-red-700" : "text-emerald-700"}`}>
                {e.delta_pennies < 0 ? "−" : "+"}{gbp(Math.abs(e.delta_pennies))}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
