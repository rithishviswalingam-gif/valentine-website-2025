import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/terms")({
  component: TermsPage,
});

function TermsPage() {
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
        <h1 className="text-3xl font-semibold text-navy">Terms of Service</h1>
        <p className="mt-2 text-sm text-slate-400">Last updated: July 2026</p>

        <div className="mt-8 space-y-6 text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-navy">1. Service Description</h2>
            <p className="mt-2">
              ResumePixel provides AI-powered resume optimization. You upload your resume
              and a job description; our AI generates a tailored version. The service is
              provided as-is with no guarantee of employment outcomes.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">2. Payment</h2>
            <p className="mt-2">
              ResumePixel charges $29 CAD per resume optimization, processed securely via
              Stripe. All prices are in Canadian dollars.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">3. Refund Policy</h2>
            <p className="mt-2">
              If you're not satisfied with your optimized resume, contact us within 7 days
              for a full refund. See our <a href="/refund" className="text-accent underline">Refund Policy</a> for details.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">4. User Responsibilities</h2>
            <p className="mt-2">
              You are responsible for the content you upload. Do not upload documents
              containing malicious code, illegal content, or others' personal information
              without consent.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">5. Limitation of Liability</h2>
            <p className="mt-2">
              ResumePixel is provided as a tool to assist with resume writing. We make no
              guarantees about interview offers, job placements, or employment outcomes.
              Our liability is limited to the purchase price of the service.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
