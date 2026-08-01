import { createFileRoute } from "@tanstack/react-router";
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  SparklesIcon,
  DocumentTextIcon,
  ArrowDownTrayIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { processResume, getPdfBase64, getSessionStatus } from "../lib/serverFns";

export const Route = createFileRoute("/process")({
  component: ProcessPage,
  validateSearch: (search: Record<string, unknown>) => {
    return {
      session: (search.session as string) || "",
    };
  },
});

type ProcessingState =
  | { phase: "loading" }
  | { phase: "waiting_payment"; sessionId: string }
  | { phase: "optimizing" }
  | {
      phase: "complete";
      optimizedText: string;
      pdfReady: boolean;
      sessionId: string;
      fileName: string;
    }
  | { phase: "error"; message: string };

const MAX_POLL_RETRIES = 30;
const PAYMENT_POLL_INTERVAL = 4000; // 4 seconds
const PROCESSING_POLL_INTERVAL = 2000; // 2 seconds

function ProcessPage() {
  const { session } = Route.useSearch();
  const [state, setState] = useState<ProcessingState>({
    phase: "loading",
  });
  const paymentPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasStartedRef = useRef(false);

  const startProcessing = useCallback(
    async (sessionId: string, currentRetries: number) => {
      setState({ phase: "optimizing" });

      try {
        const result = await processResume({ data: { sessionId } });

        if (result.status === "completed" && result.optimizedText) {
          setState({
            phase: "complete",
            optimizedText: result.optimizedText,
            pdfReady: result.pdfReady ?? false,
            sessionId,
            fileName: result.originalFileName,
          });
        } else if (result.status === "processing") {
          // This shouldn't happen with the new strict gate, but handle it
          if (currentRetries >= MAX_POLL_RETRIES) {
            setState({
              phase: "error",
              message:
                "Processing is taking longer than expected. Please try again or contact support.",
            });
            return;
          }
          setTimeout(
            () => startProcessing(sessionId, currentRetries + 1),
            PROCESSING_POLL_INTERVAL,
          );
        } else {
          setState({
            phase: "error",
            message: "Unexpected response from server.",
          });
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.";
        setState({ phase: "error", message });
      }
    },
    [],
  );

  // Poll for payment: check session status periodically
  const pollForPayment = useCallback(
    (sessionId: string) => {
      if (paymentPollRef.current) {
        clearInterval(paymentPollRef.current);
      }

      paymentPollRef.current = setInterval(async () => {
        try {
          const status = await getSessionStatus({ data: { sessionId } });

          if (!status.found) {
            setState({
              phase: "error",
              message: "Session not found. It may have expired.",
            });
            if (paymentPollRef.current)
              clearInterval(paymentPollRef.current);
            return;
          }

          if (status.status === "paid") {
            // Payment confirmed — start processing
            if (paymentPollRef.current)
              clearInterval(paymentPollRef.current);
            if (!hasStartedRef.current) {
              hasStartedRef.current = true;
              startProcessing(sessionId, 0);
            }
          } else if (status.status === "completed") {
            // Already completed — show results directly
            if (paymentPollRef.current)
              clearInterval(paymentPollRef.current);
            if (status.optimizedText) {
              setState({
                phase: "complete",
                optimizedText: status.optimizedText,
                pdfReady: status.pdfReady ?? false,
                sessionId,
                fileName: status.originalFileName ?? "resume",
              });
            } else if (!hasStartedRef.current) {
              hasStartedRef.current = true;
              startProcessing(sessionId, 0);
            }
          } else if (status.status === "processing") {
            // Still processing — keep polling via getSessionStatus
            // processResume will reject "processing" status now,
            // so we poll getSessionStatus instead
            setState({ phase: "optimizing" });
          } else if (status.status === "error") {
            setState({
              phase: "error",
              message: status.errorMessage || "An error occurred.",
            });
            if (paymentPollRef.current)
              clearInterval(paymentPollRef.current);
          }
          // For "uploaded" status, keep polling
        } catch {
          // Polling error — silently retry on next interval
        }
      }, PAYMENT_POLL_INTERVAL);
    },
    [startProcessing],
  );

  useEffect(() => {
    if (!session) {
      setState({
        phase: "error",
        message: "No session ID provided. Please start from the upload page.",
      });
      return;
    }

    if (hasStartedRef.current) return;

    // Check current session status from server
    const checkStatus = async () => {
      try {
        const status = await getSessionStatus({ data: { sessionId: session } });

        if (!status.found) {
          setState({
            phase: "error",
            message:
              "Session not found. It may have expired (sessions expire after 24 hours).",
          });
          return;
        }

        switch (status.status) {
          case "paid":
            hasStartedRef.current = true;
            startProcessing(session, 0);
            break;
          case "completed":
            // Already completed — show results directly
            if (status.optimizedText) {
              setState({
                phase: "complete",
                optimizedText: status.optimizedText,
                pdfReady: status.pdfReady ?? false,
                sessionId: session,
                fileName: status.originalFileName ?? "resume",
              });
            } else {
              hasStartedRef.current = true;
              startProcessing(session, 0);
            }
            break;
          case "processing":
            // Still processing — poll getSessionStatus
            setState({ phase: "optimizing" });
            pollForPayment(session);
            break;
          case "uploaded":
            // Payment hasn't been confirmed yet — start polling
            setState({
              phase: "waiting_payment",
              sessionId: session,
            });
            pollForPayment(session);
            break;
          case "error":
            setState({
              phase: "error",
              message: status.errorMessage || "An error occurred.",
            });
            break;
          default:
            setState({
              phase: "error",
              message: "Unknown session status.",
            });
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to check session status.";
        setState({ phase: "error", message });
      }
    };

    checkStatus();

    return () => {
      if (paymentPollRef.current) {
        clearInterval(paymentPollRef.current);
      }
    };
  }, [session, startProcessing, pollForPayment]);

  return (
    <main className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <a href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="ResumePixel" className="h-8 w-auto" />
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-12">
        {state.phase === "loading" && <LoadingState />}
        {state.phase === "waiting_payment" && (
          <WaitingPaymentState sessionId={state.sessionId} />
        )}
        {state.phase === "optimizing" && <OptimizingState />}
        {state.phase === "complete" && (
          <CompleteState
            optimizedText={state.optimizedText}
            pdfReady={state.pdfReady}
            sessionId={state.sessionId}
            fileName={state.fileName}
          />
        )}
        {state.phase === "error" && <ErrorState message={state.message} />}
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/*  Loading state                                                      */
/* ------------------------------------------------------------------ */
function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-accent" />
      <p className="mt-6 text-lg font-medium text-navy">
        Checking session status…
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Waiting for payment state                                          */
/* ------------------------------------------------------------------ */
function WaitingPaymentState({ sessionId }: { sessionId: string }) {
  return (
    <div className="flex flex-col items-center py-16">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
        <ClockIcon className="h-8 w-8 text-amber-600" />
      </div>
      <h1 className="mt-6 text-2xl font-semibold text-navy">
        Awaiting payment confirmation
      </h1>
      <p className="mt-3 max-w-md text-center text-slate-600">
        We haven't received confirmation of your payment yet. If you just paid,
        it may take a moment to process — this page will update automatically.
      </p>

      {/* Polling indicator */}
      <div className="mt-8 flex items-center gap-2 text-sm text-slate-400">
        <div className="h-3 w-3 animate-pulse rounded-full bg-accent" />
        Checking for payment confirmation…
      </div>

      <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-6 text-left">
        <h3 className="font-semibold text-navy">Haven't paid yet?</h3>
        <p className="mt-2 text-sm text-slate-600">
          Complete your $29 CAD payment via Stripe to receive your tailored
          resume. Once paid, return to this page.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              const baseStripeLink =
                "https://buy.stripe.com/3cI6oJeGOgpI2rb102dZ600";
              window.open(baseStripeLink, "_blank");
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-accent-hover"
          >
            Pay $29 CAD via Stripe
          </button>
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-navy transition-all hover:bg-slate-50"
          >
            <ArrowPathIcon className="h-5 w-5" />
            Try a different resume
          </a>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Session: {sessionId.slice(0, 8)}… (refreshes automatically)
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Optimizing state                                                   */
/* ------------------------------------------------------------------ */
function OptimizingState() {
  return (
    <div className="flex flex-col items-center py-16">
      {/* Animated teal indicator */}
      <div className="relative">
        <div className="h-16 w-16 rounded-full bg-accent-light flex items-center justify-center">
          <SparklesIcon className="h-8 w-8 text-accent animate-pulse" />
        </div>
        <div className="absolute inset-0 rounded-full border-2 border-accent animate-ping opacity-30" />
      </div>

      <h1 className="mt-8 text-2xl font-semibold text-navy">
        Optimizing your resume…
      </h1>
      <p className="mt-3 max-w-md text-center text-slate-600">
        Our AI is analyzing the job description and tailoring your resume to
        match. This typically takes under a minute.
      </p>

      {/* Progress bar */}
      <div className="mt-8 w-full max-w-md">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-accent" />
        </div>
      </div>

      <div className="mt-10 space-y-3">
        {[
          "Analyzing job description keywords...",
          "Matching your experience...",
          "Restructuring for ATS compatibility...",
          "Formatting final resume...",
        ].map((step, i) => (
          <div
            key={step}
            className="flex items-center gap-3 text-sm text-slate-500"
            style={{ opacity: 0.3 + (i + 1) * 0.17 }}
          >
            <CheckCircleIcon className="h-4 w-4 text-accent" />
            {step}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Complete state                                                     */
/* ------------------------------------------------------------------ */
function CompleteState({
  optimizedText,
  pdfReady,
  sessionId,
  fileName,
}: {
  optimizedText: string;
  pdfReady: boolean;
  sessionId: string;
  fileName: string;
}) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownload = useCallback(async () => {
    if (!pdfReady || isDownloading) return;
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const result = await getPdfBase64({ data: { sessionId } });
      // Convert base64 to blob and trigger download
      const byteChars = atob(result.base64);
      const byteNums = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNums[i] = byteChars.charCodeAt(i);
      }
      const byteArr = new Uint8Array(byteNums);
      const blob = new Blob([byteArr], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("PDF download failed:", err);
      setDownloadError(
        err instanceof Error
          ? err.message
          : "Download failed. Please try again.",
      );
    } finally {
      setIsDownloading(false);
    }
  }, [pdfReady, isDownloading, sessionId]);

  return (
    <div>
      {/* Success header */}
      <div className="flex items-center gap-4 rounded-2xl bg-accent-light p-6">
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-accent">
          <CheckCircleIcon className="h-7 w-7 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-navy">
            Your tailored resume is ready!
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Optimized from &ldquo;{fileName}&rdquo; — tailored for your target
            role.
          </p>
        </div>
      </div>

      {/* Download button */}
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleDownload}
          disabled={!pdfReady || isDownloading}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-accent-hover hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isDownloading ? (
            <>
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Downloading…
            </>
          ) : (
            <>
              <ArrowDownTrayIcon className="h-5 w-5" />
              Download as PDF
            </>
          )}
        </button>
        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-navy transition-all hover:bg-slate-50"
        >
          <ArrowPathIcon className="h-5 w-5" />
          Optimize another resume
        </a>
      </div>

      {/* Download error */}
      {downloadError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="flex items-center gap-2 text-sm text-red-700">
            <ExclamationTriangleIcon className="h-5 w-5 flex-shrink-0" />
            {downloadError}
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="mt-2 text-sm font-medium text-red-700 underline hover:text-red-800"
          >
            Try again
          </button>
        </div>
      )}

      {/* Resume preview card */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <DocumentTextIcon className="h-5 w-5 text-accent" />
          <h2 className="font-semibold text-navy">
            Optimized Resume Preview
          </h2>
        </div>
        <div className="p-6">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
            {optimizedText}
          </pre>
        </div>
      </div>

      {/* Bottom trust */}
      <p className="mt-6 text-center text-sm text-slate-400">
        Your documents are processed in-memory and deleted after 24 hours. We
        never use your data to train AI models.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Error state                                                        */
/* ------------------------------------------------------------------ */
function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center py-16">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
        <ExclamationTriangleIcon className="h-8 w-8 text-red-500" />
      </div>
      <h1 className="mt-6 text-2xl font-semibold text-navy">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-center text-slate-600">{message}</p>
      <div className="mt-8 flex gap-3">
        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-accent-hover"
        >
          <ArrowPathIcon className="h-5 w-5" />
          Try again
        </a>
      </div>
    </div>
  );
}
