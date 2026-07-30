import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/refund")({
  component: RefundPage,
});

function RefundPage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <a href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="ResumePixel" className="h-8 w-auto" />
          </a>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-semibold text-navy">Refund Policy</h1>
        <p className="mt-2 text-sm text-slate-400">Last updated: July 2026</p>

        <div className="mt-8 space-y-6 text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-navy">Our Promise</h2>
            <p className="mt-2">
              We want every customer to be satisfied with their optimized resume. If
              you're not happy with the result, we'll make it right — either by
              re-processing your resume or issuing a full refund.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">Eligibility</h2>
            <p className="mt-2">
              Refund requests must be submitted within 7 days of purchase. To request a
              refund, contact us at hello@resumepixel.com with your session ID
              (shown after upload).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">Processing</h2>
            <p className="mt-2">
              Refunds are processed within 5 business days and returned to the original
              payment method via Stripe.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
