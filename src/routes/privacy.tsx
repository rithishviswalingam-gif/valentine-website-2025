import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
});

function PrivacyPage() {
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
        <h1 className="text-3xl font-semibold text-navy">Privacy Policy</h1>
        <p className="mt-2 text-sm text-slate-400">Last updated: July 2026</p>

        <div className="mt-8 space-y-6 text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-navy">1. Information We Collect</h2>
            <p className="mt-2">
              When you use ResumePixel, you upload a resume (PDF or DOCX) and a job description.
              We process these solely to generate your tailored resume. We do not collect your
              name, email, or any personal information beyond what is in the documents you upload.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">2. How We Use Your Information</h2>
            <p className="mt-2">
              Your uploaded documents are used exclusively to generate your optimized resume.
              Processing happens server-side and the results are delivered directly to you.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">3. Data Retention</h2>
            <p className="mt-2">
              All uploaded files and generated resumes are automatically deleted within 24 hours
              of processing. We do not maintain long-term copies of your documents.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">4. Data Sharing</h2>
            <p className="mt-2">
              We do not sell, share, or rent your personal information or uploaded documents to
              any third parties. We do not use your data to train AI models.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">5. Payment Processing</h2>
            <p className="mt-2">
              Payments are processed through Stripe. We never see or store your credit card
              information. Stripe's privacy policy applies to all payment data.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-navy">6. Contact</h2>
            <p className="mt-2">
              Questions about this policy? Contact us at hello@resumepixel.com.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
