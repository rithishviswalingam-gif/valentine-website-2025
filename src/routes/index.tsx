import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  ArrowUpTrayIcon,
  BriefcaseIcon,
  SparklesIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  CurrencyDollarIcon,
  ClockIcon,
  ArrowPathIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  ArrowRightIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { uploadResume } from "../lib/serverFns";
import { MAX_JOB_DESCRIPTION_LENGTH } from "../lib/jobDescription";

export const Route = createFileRoute("/")({
  component: Home,
});

/* ------------------------------------------------------------------ */
/*  Section 1 — Header                                                */
/* ------------------------------------------------------------------ */
function Header() {
  return (
    <header className="sticky top-0 z-50 h-16 bg-white border-b border-slate-200">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-6">
        {/* Logo */}
        <a href="#" className="flex items-center gap-2">
          <img src="/logo.png" alt="ResumePixel" className="h-8 w-auto" />
        </a>
        {/* CTA */}
        <a
          href="#upload"
          className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-accent transition-colors hover:text-accent-hover"
        >
          Get started
          <ArrowRightIcon className="h-4 w-4" />
        </a>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 2 — Hero                                                   */
/* ------------------------------------------------------------------ */
function Hero() {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-3xl text-center">
          {/* Eyebrow badge */}
          <span className="inline-block rounded-full bg-accent-light px-4 py-1.5 text-sm font-medium text-accent-hover">
            AI-Powered Resume Optimization
          </span>

          {/* Headline */}
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-navy sm:text-5xl lg:text-6xl">
            Your resume, perfectly tailored to every job.
          </h1>

          {/* Subheadline */}
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 sm:text-xl">
            Upload your resume and a job description. Our AI rewrites and
            optimizes it for that specific role — typically within 5 minutes.
          </p>

          {/* CTA */}
          <div className="mt-8">
            <a
              href="#upload"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white shadow-sm transition-all duration-150 hover:bg-accent-hover hover:shadow-md"
            >
              Try it now — $29 CAD
              <ArrowRightIcon className="h-5 w-5" />
            </a>
          </div>

          {/* Trust line */}
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-400">
            <LockClosedIcon className="h-4 w-4" />
            One-time payment. No subscription. ATS-optimized output.
          </p>
        </div>

        {/* Before/After resume cards */}
        <div className="mt-16 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-8">
          {/* Before card */}
          <div className="w-full max-w-xs rounded-xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-400">
              Before
            </p>
            <div className="space-y-2.5">
              <div className="h-2.5 w-full rounded bg-slate-300" />
              <div className="h-2.5 w-3/4 rounded bg-slate-300" />
              <div className="h-2.5 w-5/6 rounded bg-slate-300" />
              <div className="h-2.5 w-2/3 rounded bg-slate-300" />
              <div className="mt-4 h-2 w-1/3 rounded bg-slate-300" />
              <div className="h-2 w-full rounded bg-slate-200" />
              <div className="h-2 w-4/5 rounded bg-slate-200" />
              <div className="h-2 w-3/4 rounded bg-slate-200" />
            </div>
          </div>

          {/* Arrow */}
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white shadow sm:flex-shrink-0">
            <ArrowRightIcon className="h-5 w-5" />
          </div>

          {/* After card */}
          <div className="w-full max-w-xs rounded-xl border border-accent/30 bg-white p-5 shadow-md">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-accent-hover">
              After — tailored
            </p>
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-1/2 rounded bg-accent/60" />
                <CheckCircleIcon className="h-3.5 w-3.5 text-accent" />
              </div>
              <div className="h-2.5 w-4/5 rounded bg-slate-300" />
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2/3 rounded bg-accent/60" />
                <CheckCircleIcon className="h-3.5 w-3.5 text-accent" />
              </div>
              <div className="h-2.5 w-3/4 rounded bg-slate-300" />
              <div className="mt-4 h-2 w-1/2 rounded bg-accent/60" />
              <div className="h-2 w-full rounded bg-slate-300" />
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-3/4 rounded bg-accent/60" />
                <CheckCircleIcon className="h-3.5 w-3.5 text-accent" />
              </div>
              <div className="h-2 w-4/5 rounded bg-slate-300" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 3 — How It Works                                           */
/* ------------------------------------------------------------------ */
const steps = [
  {
    icon: ArrowUpTrayIcon,
    title: "1. Upload your resume",
    description:
      "PDF or DOCX. Your current resume, exactly as it is. We'll take it from here.",
  },
  {
    icon: BriefcaseIcon,
    title: "2. Paste the job description",
    description:
      "Copy and paste the job posting, or drop the URL. We'll analyze what they're looking for.",
  },
  {
    icon: SparklesIcon,
    title: "3. Receive your tailored resume",
    description:
      "Our AI rewrites your resume to highlight relevant experience, match keywords, and pass ATS filters. Delivered within minutes.",
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-slate-50 py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="text-center text-3xl font-semibold tracking-tight text-navy">
          How it works
        </h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-light">
                <step.icon className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-navy">
                {step.title}
              </h3>
              <p className="mt-2 text-slate-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 4 — Upload & Pay                                           */
/* ------------------------------------------------------------------ */
function UploadAndPay() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    sessionId: string;
    stripeLink: string | null;
    isDemo: boolean;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File | null) => {
    setError(null);
    if (!f) return;
    // Validate file type
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!validTypes.includes(f.type)) {
      setError("Only PDF and DOCX files are accepted.");
      return;
    }
    // Validate file size (10MB)
    if (f.size > 10 * 1024 * 1024) {
      setError("File too large. Maximum is 10MB.");
      return;
    }
    setFile(f);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      handleFile(e.dataTransfer.files[0] ?? null);
    },
    [handleFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false);
  }, []);

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFile(e.target.files?.[0] ?? null);
    },
    [handleFile],
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);

      if (!file) {
        setError("Please upload your resume (PDF or DOCX).");
        return;
      }
      if (!jobDescription || jobDescription.trim().length < 20) {
        setError(
          "Please paste the job description (minimum 20 characters).",
        );
        return;
      }
      if (jobDescription.length > MAX_JOB_DESCRIPTION_LENGTH) {
        setError(
          `Job description is too long (${jobDescription.length.toLocaleString()} characters). The maximum supported length is ${MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()} characters. Please shorten your description and try again.`,
        );
        return;
      }

      setIsSubmitting(true);

      try {
        // Read file as base64
        const arrayBuffer = await file.arrayBuffer();
        const base64 = btoa(
          String.fromCharCode(...new Uint8Array(arrayBuffer)),
        );

        const result = await uploadResume({
          data: {
            fileBase64: base64,
            fileName: file.name,
            fileType: file.type,
            jobDescription: jobDescription.trim(),
          },
        });

        const sessionId = result.sessionId;
        const stripeLink =
          import.meta.env.VITE_STRIPE_PAYMENT_LINK ||
          "https://buy.stripe.com/PLACEHOLDER";
        const isDemo = stripeLink === "https://buy.stripe.com/PLACEHOLDER";

        // Show post-upload UI: payment link + resume access
        setUploadResult({
          sessionId,
          stripeLink: isDemo ? null : stripeLink,
          isDemo,
        });
        setIsSubmitting(false);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Upload failed. Please try again.",
        );
        setIsSubmitting(false);
      }
    },
    [file, jobDescription],
  );

  const removeFile = useCallback(() => {
    setFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  return (
    <section id="upload" className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-10 lg:grid-cols-5">
          {/* Left — Upload form */}
          <div className="lg:col-span-3">
            <h2 className="text-3xl font-semibold tracking-tight text-navy">
              Ready to level up your resume?
            </h2>
            <p className="mt-2 text-slate-600">
              $29 CAD. One-time. No account needed.
            </p>

            {!uploadResult ? (
              <form onSubmit={handleSubmit}>
                {/* Resume dropzone */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
                <div
                  className={`mt-8 cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
                    isDragOver
                      ? "border-accent bg-accent-light/30"
                      : file
                        ? "border-accent bg-accent-light/20"
                        : "border-slate-300 hover:border-accent"
                  }`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                >
                  {file ? (
                    <div>
                      <DocumentTextIcon className="mx-auto h-10 w-10 text-accent" />
                      <p className="mt-3 font-medium text-navy">{file.name}</p>
                      <p className="mt-1 text-sm text-slate-400">
                        {(file.size / 1024 / 1024).toFixed(1)} MB — ready to
                        upload
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile();
                        }}
                        className="mt-3 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <XCircleIcon className="h-4 w-4" />
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div>
                      <ArrowUpTrayIcon className="mx-auto h-10 w-10 text-accent" />
                      <p className="mt-3 font-medium text-navy">
                        Click to upload or drag and drop
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        PDF or DOCX, up to 10 MB
                      </p>
                    </div>
                  )}
                </div>

                {/* Job description textarea */}
                <div className="mt-6">
                  <label
                    htmlFor="job-desc"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Job description
                  </label>
                  <textarea
                    id="job-desc"
                    rows={6}
                    placeholder="Paste the job description here..."
                    value={jobDescription}
                    onChange={(e) => {
                      setJobDescription(e.target.value);
                      setError(null);
                    }}
                    className="mt-2 block w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 placeholder-slate-400 shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2"
                  />
                  {/* Live character counter */}
                  <div
                    className={`mt-1.5 flex items-center justify-between text-xs ${
                      jobDescription.length > MAX_JOB_DESCRIPTION_LENGTH
                        ? "text-red-600 font-medium"
                        : jobDescription.length > MAX_JOB_DESCRIPTION_LENGTH * 0.9
                          ? "text-amber-600"
                          : "text-slate-400"
                    }`}
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    <span>
                      {jobDescription.length.toLocaleString()} /{" "}
                      {MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()} characters
                      {jobDescription.length > MAX_JOB_DESCRIPTION_LENGTH &&
                        " — over limit"}
                    </span>
                    {jobDescription.length > 0 && (
                      <span>
                        {Math.round(
                          (jobDescription.length / MAX_JOB_DESCRIPTION_LENGTH) * 100,
                        )}
                        %
                      </span>
                    )}
                  </div>
                </div>

                {/* Error message */}
                {error && (
                  <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <ExclamationTriangleIcon className="h-5 w-5 flex-shrink-0" />
                    {error}
                  </div>
                )}

                {/* CTA */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white shadow-sm transition-all duration-150 hover:bg-accent-hover hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Uploading…
                    </>
                  ) : (
                    <>
                      Upload &amp; Continue
                      <ArrowRightIcon className="h-5 w-5" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* Post-upload success state */
              <div className="mt-8 rounded-xl border-2 border-accent bg-accent-light/10 p-8 text-center">
                <CheckCircleIcon className="mx-auto h-12 w-12 text-accent" />
                <h3 className="mt-4 text-xl font-semibold text-navy">
                  Resume uploaded!
                </h3>
                <p className="mt-2 text-slate-600">
                  Your resume is ready to be optimized.
                  <br />
                  <span className="text-xs text-slate-400">
                    Session ID: {uploadResult.sessionId.slice(0, 8)}…
                  </span>
                </p>
                {uploadResult.stripeLink && (
                  <a
                    href={uploadResult.stripeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white shadow-sm transition-all duration-150 hover:bg-accent-hover hover:shadow-md"
                  >
                    <LockClosedIcon className="h-5 w-5" />
                    Step 1: Pay $29 CAD via Stripe
                  </a>
                )}
                <a
                  href={`/process?session=${uploadResult.sessionId}`}
                  className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border-2 px-8 py-3.5 text-base font-semibold transition-all duration-150 ${
                    uploadResult.isDemo
                      ? "border-accent bg-accent text-white hover:bg-accent-hover"
                      : "border-slate-300 text-slate-600 hover:border-accent hover:text-accent"
                  }`}
                >
                  <SparklesIcon className="h-5 w-5" />
                  {uploadResult.isDemo
                    ? "Get my optimized resume →"
                    : "Step 2: Get my optimized resume →"}
                </a>
                <p className="mt-4 text-xs text-slate-400">
                  {uploadResult.stripeLink
                    ? "Pay first, then click Step 2 to receive your tailored resume."
                    : "Click above to generate your optimized resume now."}
                </p>
              </div>
            )}
          </div>

          {/* Right — Order summary card */}
          <div className="lg:col-span-2">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-8 shadow-md">
              <h3 className="text-xl font-semibold text-navy">
                Order summary
              </h3>
              <div className="mt-6 flex items-center justify-between border-b border-slate-100 pb-4">
                <span className="text-slate-600">Resume optimization</span>
                <span className="font-semibold text-navy">$29 CAD</span>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-lg font-semibold text-navy">Total</span>
                <span className="text-lg font-bold text-navy">$29 CAD</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">One-time payment</p>

              {/* Trust signals */}
              <div className="mt-8 space-y-3 border-t border-slate-100 pt-6">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <LockClosedIcon className="h-4 w-4 text-accent" />
                  Secure payment via Stripe
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <CheckCircleIcon className="h-4 w-4 text-accent" />
                  No account required
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <SparklesIcon className="h-4 w-4 text-accent" />
                  Digital delivery
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 5 — Why ResumePixel                                        */
/* ------------------------------------------------------------------ */
const reasons = [
  {
    icon: SparklesIcon,
    title: "AI that actually reads the job description",
    description:
      "Our AI analyzes every requirement, skill, and keyword in the job posting — then restructures your resume to match. Not just keyword stuffing, but intelligent rewriting that hiring managers respond to.",
  },
  {
    icon: ShieldCheckIcon,
    title: "ATS-optimized output",
    description:
      "Most large companies use Applicant Tracking Systems that auto-reject resumes before a human sees them. We format your resume to pass these filters while staying readable for real recruiters.",
  },
  {
    icon: CurrencyDollarIcon,
    title: "One payment, no subscription",
    description:
      "$29 CAD, once. No recurring charges, no auto-renewing subscriptions, no account to manage. Pay for what you need, when you need it.",
  },
  {
    icon: ArrowPathIcon,
    title: "Your data, processed and deleted",
    description:
      "Your resume and job description are processed in memory and deleted within 24 hours. We don't store your documents, share them, or use them to train AI models.",
  },
  {
    icon: ClockIcon,
    title: "Delivered within minutes",
    description:
      "Most resumes are optimized within 5 minutes. Complex or lengthy documents may take longer, but you'll never wait hours.",
  },
  {
    icon: LockClosedIcon,
    title: "Secure payment via Stripe",
    description:
      "Payments are processed securely through Stripe. We never see or store your credit card details.",
  },
];

function WhyResumePixel() {
  return (
    <section className="bg-slate-50 py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="text-center text-3xl font-semibold tracking-tight text-navy">
          Why job seekers choose ResumePixel
        </h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {reasons.map((r) => (
            <div
              key={r.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-light">
                <r.icon className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-navy">{r.title}</h3>
              <p className="mt-2 text-slate-600">{r.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 6 — FAQ                                                    */
/* ------------------------------------------------------------------ */
const faqs = [
  {
    q: "How does the AI tailor my resume?",
    a: "Our AI analyzes the job description for key skills, requirements, and keywords. It then restructures your resume to highlight matching experience, incorporates relevant keywords naturally, and formats everything for ATS compatibility.",
  },
  {
    q: "Is my data secure?",
    a: "Yes. Your resume and job description are processed in-memory and deleted immediately after delivery. We don't store your documents or use them to train AI models.",
  },
  {
    q: "What format do I get?",
    a: "You receive a PDF optimized for both ATS systems and human recruiters. Clean, professional formatting that preserves your content's integrity.",
  },
  {
    q: "How long does it take?",
    a: "Most resumes are delivered within 5 minutes. Complex or very long resumes may take up to 10 minutes.",
  },
  {
    q: "What if I'm not satisfied?",
    a: "If the output doesn't meet your expectations, contact us within 7 days for a full refund. We stand behind our quality.",
  },
];

function FaqItem({
  q,
  a,
  isOpen,
  onToggle,
}: {
  q: string;
  a: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        className="flex w-full items-center justify-between px-6 py-5 text-left"
        onClick={onToggle}
      >
        <span className="pr-4 text-lg font-semibold text-navy">{q}</span>
        {isOpen ? (
          <ChevronUpIcon className="h-5 w-5 flex-shrink-0 text-slate-400" />
        ) : (
          <ChevronDownIcon className="h-5 w-5 flex-shrink-0 text-slate-400" />
        )}
      </button>
      {isOpen && (
        <div className="border-t border-slate-100 px-6 pb-5">
          <p className="text-slate-600 leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-white py-20">
      <div className="mx-auto max-w-2xl px-6">
        <h2 className="text-center text-3xl font-semibold tracking-tight text-navy">
          Frequently asked questions
        </h2>
        <div className="mt-10 space-y-3">
          {faqs.map((faq, i) => (
            <FaqItem
              key={faq.q}
              q={faq.q}
              a={faq.a}
              isOpen={openIndex === i}
              onToggle={() => setOpenIndex(openIndex === i ? null : i)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 7 — Footer                                                 */
/* ------------------------------------------------------------------ */
function Footer() {
  return (
    <footer className="bg-navy py-12 text-white">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <a href="#" className="inline-block">
              <img src="/logo.png" alt="ResumePixel" className="h-7 w-auto brightness-0 invert" />
            </a>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              AI-powered resume tailoring for job seekers.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Product
            </h4>
            <ul className="mt-4 space-y-2">
              <li>
                <a href="#how-it-works" className="text-sm text-slate-400 transition-colors hover:text-white">
                  How it works
                </a>
              </li>
              <li>
                <a href="#upload" className="text-sm text-slate-400 transition-colors hover:text-white">
                  Pricing
                </a>
              </li>
              <li>
                <a href="#faq" className="text-sm text-slate-400 transition-colors hover:text-white">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Legal
            </h4>
            <ul className="mt-4 space-y-2">
              <li>
                <a href="/privacy" className="text-sm text-slate-400 transition-colors hover:text-white">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" className="text-sm text-slate-400 transition-colors hover:text-white">
                  Terms of Service
                </a>
              </li>
              <li>
                <a href="/refund" className="text-sm text-slate-400 transition-colors hover:text-white">
                  Refund Policy
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Contact
            </h4>
            <ul className="mt-4 space-y-2">
              <li>
                <a
                  href="mailto:hello@resumepixel.com"
                  className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-white"
                >
                  <EnvelopeIcon className="h-4 w-4" />
                  hello@resumepixel.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 border-t border-slate-700 pt-6 text-center text-sm text-slate-500">
          <p>&copy; 2025 ResumePixel. All rights reserved. Built with ❤️ for job seekers.</p>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 8 — Mobile sticky CTA bar                                  */
/* ------------------------------------------------------------------ */
function MobileCtaBar() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const uploadSection = document.getElementById("upload");
      if (!uploadSection) return;
      const rect = uploadSection.getBoundingClientRect();
      // Show when user has scrolled past the upload section
      setVisible(rect.bottom < 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 bg-accent px-4 py-3 sm:hidden">
      <a
        href="#upload"
        className="flex items-center justify-between text-white"
      >
        <span className="text-sm font-semibold">Get your tailored resume</span>
        <span className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-4 py-1.5 text-sm font-semibold">
          Try now
          <ArrowRightIcon className="h-4 w-4" />
        </span>
      </a>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Home — page composition                                            */
/* ------------------------------------------------------------------ */
function Home() {
  return (
    <main>
      <Header />
      <Hero />
      <HowItWorks />
      <UploadAndPay />
      <WhyResumePixel />
      <FAQ />
      <Footer />
      <MobileCtaBar />
    </main>
  );
}
