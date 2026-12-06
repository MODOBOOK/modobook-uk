import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PrivacyPolicyContent } from '@/components/PrivacyPolicyContent';
import { fetchActiveTerms, type ActiveTerms } from '@/lib/platform-terms';

export function SignupLegalReview({ open, onDismiss, onAccept }: {
  open: boolean;
  onDismiss: () => void;
  onAccept: () => void;
}) {
  const [terms, setTerms] = useState<ActiveTerms | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setTerms(null);
    setError(false);
    fetchActiveTerms().then((active) => {
      if (cancelled) return;
      setTerms(active);
      setError(!active);
    }).catch(() => {
      if (!cancelled) setError(true);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [open, attempt]);

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) onDismiss(); }}>
      <DialogContent className="modo-marketing flex max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
        <DialogHeader className="shrink-0 border-b px-6 py-5 pr-12">
          <DialogTitle>Terms & Conditions and Privacy Policy</DialogTitle>
          <DialogDescription>Review both documents below before accepting and creating your account.</DialogDescription>
        </DialogHeader>
        <div role="region" aria-label="Terms and Privacy document" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">
          {loading ? <p role="status">Loading Terms & Conditions…</p> : error ? (
            <div role="alert">
              <p>We couldn’t load the Terms & Conditions. Please try again before accepting.</p>
              <Button type="button" variant="outline" className="mt-3" onClick={() => setAttempt((value) => value + 1)}>Try again</Button>
            </div>
          ) : terms ? (
            <>
              <h2 className="font-serif text-3xl tracking-tight">Terms & Conditions</h2>
              <p className="mt-2 text-sm text-muted-foreground">Version {terms.version}</p>
              <article className="prose prose-sm mt-5 max-w-none [&_h2]:mt-6 [&_p]:leading-relaxed">
                <ReactMarkdown>{terms.body_markdown}</ReactMarkdown>
              </article>
              <section className="mt-8 border-t pt-8"><PrivacyPolicyContent embedded /></section>
            </>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button type="button" variant="outline" onClick={onDismiss}>Cancel</Button>
          <Button type="button" disabled={loading || error || !terms} onClick={() => { if (!loading && !error && terms) onAccept(); }}>I agree & accept</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}