import { useEffect, useReducer, useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { signUpFromWaitlist } from "@/lib/waitlist.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Loader2 } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import { SignupLegalReview } from "@/components/SignupLegalReview";
import { legalReviewReducer } from "@/lib/signup-legal-review";
import { fetchActiveTerms, recordTermsAcceptance } from "@/lib/platform-terms";
import { captureReferralFromUrl, getStoredReferral, storeReferral } from "@/lib/referral-capture";
import { Gift } from "lucide-react";


import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { as?: "prescriber"; next?: string; email?: string } => ({
    as: s.as === "prescriber" ? "prescriber" : undefined,
    next: typeof s.next === "string" && s.next.startsWith("/") ? s.next : undefined,
    email: typeof s.email === "string" ? s.email : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Create your account | MODO" },
      { name: "description", content: "Create your MODO practitioner account — first month free, no card details required." },
      { property: "og:title", content: "Create your account | MODO" },
      { property: "og:description", content: "Create your MODO practitioner account — first month free, no card details required." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { as, next, email: prefillEmail } = Route.useSearch();
  const isPrescriberFlow = as === "prescriber";
  const postAuthTo = () =>
    next
      ? ({ to: next } as any)
      : { to: isPrescriberFlow ? "/hub/verification" : "/dashboard" };
  const [email, setEmail] = useState(prefillEmail ?? "");
  const [password, setPassword] = useState("");

  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [signupName, setSignupName] = useState("");
  const [legalReview, dispatchLegalReview] = useReducer(legalReviewReducer, 'unchecked');
  const acceptedTerms = legalReview === 'accepted';
  const [referralCode, setReferralCode] = useState("");
  useEffect(() => {
    const stored = captureReferralFromUrl() ?? getStoredReferral();
    if (stored) setReferralCode(stored);
  }, []);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");

  const createAccount = useServerFn(signUpFromWaitlist);


  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { toast.error("Password must be at least 8 characters."); return; }
    if (!acceptedTerms) { toast.error("Please accept the Terms & Conditions to continue."); return; }
    setLoading(true);
    try {
      const res = await createAccount({ data: { email, password, name: signupName || null } });
      if (!res.ok) {
        setLoading(false);
        toast.error(res.error);
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      setLoading(false);
      if (error) { toast.error(error.message); return; }
      try {
        const active = await fetchActiveTerms();
        if (active) await recordTermsAcceptance(active.id, "signup");
      } catch {
        // acceptance is re-prompted by the in-app gate if this fails
      }
      toast.success("Welcome to MODO");
      router.navigate(postAuthTo());
    } catch (err) {
      setLoading(false);
      toast.error("Could not create your account. Please try again.");
    }
  }


  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    if (!forgotEmail) return;
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("If an account exists, we've sent a reset link.");
    setForgotOpen(false);
  }


  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    router.navigate(postAuthTo());
  }


  return (
    <div className="modo-marketing flex min-h-screen items-center justify-center px-4 py-12" style={{ background: "var(--grad-page)" }}>
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-6">
          <Link to="/" aria-label="MODO home">
            <BrandMark size="lg" />
          </Link>
        </div>

        <div className="rounded-2xl border bg-card shadow-[0_18px_40px_-24px_rgba(14,13,11,0.18)]" style={{ borderColor: "var(--hairline)" }}>
          <div className="space-y-5 p-6 sm:p-8">
            <div className="grid grid-cols-2 gap-1 rounded-full p-1" style={{ background: "var(--secondary)" }}>
              {(["signup", "signin"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-full px-3 py-2 text-xs font-medium tracking-wide transition-all ${mode === m ? "shadow-sm" : ""}`}
                  style={
                    mode === m
                      ? { background: "var(--card)", color: "var(--foreground)" }
                      : { color: "var(--muted-foreground)" }
                  }
                >
                  {m === "signin" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>

            {mode === "signup" ? (
            <>
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signup-name">Full name</Label>
                <Input id="signup-name" value={signupName} onChange={(e) => setSignupName(e.target.value)} placeholder="Jane Smith" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-email">Work email</Label>
                <Input id="signup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@clinic.co.uk" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-password">Password</Label>
                <Input id="signup-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} placeholder="At least 8 characters" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-ref" className="flex items-center gap-1.5">
                  <Gift className="h-3.5 w-3.5 text-primary" /> Referral code <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="signup-ref"
                  value={referralCode}
                  onChange={(e) => {
                    const v = e.target.value.toUpperCase();
                    setReferralCode(v);
                    storeReferral(v);
                  }}
                  placeholder="e.g. AESTHETICSB25"
                  className="uppercase"
                  autoComplete="off"
                />
                {referralCode.trim() && (
                  <p className="text-xs text-primary">Referred — 25% off your first 3 paid months will apply automatically.</p>
                )}
              </div>
              <label htmlFor="signup-terms" className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs leading-relaxed" style={{ borderColor: "var(--hairline)", background: "var(--paper)" }}>
                <Checkbox
                  id="signup-terms"
                  aria-label="I have read and accept the Terms & Conditions and Privacy Policy"
                  aria-haspopup="dialog"
                  checked={acceptedTerms}
                  onCheckedChange={() => dispatchLegalReview({ type: 'toggle' })}
                  className="mt-0.5"
                />
                <span className="text-muted-foreground">
                  I have read and accept the{" "}
                  <span className="font-medium text-foreground underline underline-offset-2">
                    Terms &amp; Conditions
                  </span>{" "}
                  and{" "}
                  <span className="font-medium text-foreground underline underline-offset-2">
                    Privacy Policy
                  </span>.
                </span>
              </label>
              <Button type="submit" className="w-full rounded-full" disabled={loading || !acceptedTerms}>
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Create my account
              </Button>

            </form>
            <SignupLegalReview
              open={legalReview === 'reviewing'}
              onDismiss={() => dispatchLegalReview({ type: 'dismiss' })}
              onAccept={() => dispatchLegalReview({ type: 'accept', documentReady: true })}
            />
            </>
            ) : (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full rounded-full" disabled={loading}>
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Sign in
              </Button>
              <button
                type="button"
                className="block w-full text-center text-xs text-muted-foreground underline-offset-2 hover:underline"
                onClick={() => { setForgotOpen((v) => !v); setForgotEmail(email); }}
              >
                Forgot password?
              </button>
              {forgotOpen && (
                <div className="rounded-xl border p-3" style={{ borderColor: "var(--hairline)", background: "var(--paper)" }}>
                  <Label htmlFor="forgot-email" className="text-xs">Send a reset link to</Label>
                  <div className="mt-1 flex gap-2">
                    <Input id="forgot-email" type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="you@example.com" />
                    <Button type="button" size="sm" onClick={handleForgot} disabled={loading || !forgotEmail}>Send</Button>
                  </div>
                </div>
              )}
            </form>
            )}

          </div>
        </div>

        <p className="mt-6 text-center text-xs tracking-wide" style={{ color: "var(--muted-foreground)" }}>
          <Link to="/" className="underline underline-offset-4 hover:opacity-70">← Back to modobook.uk</Link>
        </p>
      </div>
    </div>
  );
}
