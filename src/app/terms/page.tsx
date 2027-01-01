import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles, ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service — FlowCrisp",
  description:
    "Terms of Service, subscription billing, acceptable use, and refund policy for FlowCrisp (flowcrisp.com).",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200">
      <header className="border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5 select-none">
            <img
              src="/logo.png"
              alt="FlowCrisp"
              className="h-8 w-8 rounded-lg object-cover"
            />
            <span className="font-display text-sm font-bold text-zinc-100">FlowCrisp</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-12 space-y-8 text-sm leading-relaxed text-zinc-300">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Legal & Compliance
          </p>
          <h1 className="mt-1 text-3xl font-bold text-zinc-100">
            Terms of Service
          </h1>
          <p className="mt-2 text-xs text-zinc-400">
            Last Updated: December 17, 2026 • Domain: https://flowcrisp.com
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using <strong>FlowCrisp</strong> (
            <strong>https://flowcrisp.com</strong>), including FlowCrisp Social,
            FlowCrisp WhatsApp, our web dashboard, MCP server, and REST APIs,
            you agree to be bound by these Terms of Service and our{" "}
            <Link href="/privacy" className="text-indigo-400 underline">
              Privacy Policy
            </Link>
            . In addition, by using FlowCrisp&apos;s YouTube features inside our
            web dashboard, you explicitly agree to be bound by the{" "}
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              YouTube Terms of Service
            </a>{" "}
            and{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              Google Privacy Policy
            </a>
            .
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            2. Accounts &amp; API Security
          </h2>
          <p>
            You are responsible for maintaining the confidentiality of your
            login credentials and API keys (<code>fc_live_*</code>). Any actions
            performed via your web session, REST API key, or connected AI agent
            (such as Claude, ChatGPT, Cursor, or n8n) are your responsibility.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            3. Plans, Billing &amp; Subscriptions
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              FlowCrisp offers a Free Tier, <strong>Single-App Plans</strong>{" "}
              (such as FlowCrisp Social Pro), and{" "}
              <strong>FlowCrisp All-Access Bundles</strong> unlocking all
              current and future apps on flowcrisp.com.
            </li>
            <li>
              Paid plans are billed in 30-day cycles via{" "}
              <strong>Razorpay</strong> (INR / UPI / Cards) or{" "}
              <strong>Stripe</strong> (USD International).
            </li>
            <li>
              If a paid plan expires without renewal, your account automatically
              reverts to the Starter Free tier while preserving your existing
              configuration.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            4. Cancellation &amp; Refund Policy
          </h2>
          <p>
            You may stop renewing your plan at any time. Because FlowCrisp
            provides immediate digital access to API quotas and automation
            infrastructure, payments are generally non-refundable once
            substantial API/publishing quota has been used. However, if you
            experience a billing error, duplicate charge, or technical issue
            within <strong>7 days of purchase</strong>, contact{" "}
            <a
              href="mailto:support@flowcrisp.com"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              support@flowcrisp.com
            </a>{" "}
            and we will review and issue a full refund where appropriate.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            5. Acceptable Use &amp; Third-Party Platform Policies
          </h2>
          <p>
            You agree to comply with the terms and community guidelines of all
            connected third-party platforms, including Meta (Instagram &amp;
            Facebook) and Google (YouTube). FlowCrisp uses YouTube API Services;
            by connecting a YouTube channel or publishing content to YouTube
            through the FlowCrisp web dashboard, you agree to be bound by the{" "}
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              YouTube Terms of Service
            </a>
            . All YouTube features (connecting channels, uploading/publishing
            videos, reading comments, and viewing unmodified YouTube Data API v3
            statistics) operate exclusively inside the authenticated FlowCrisp
            web dashboard (<code>https://flowcrisp.com/app</code>) and are
            strictly excluded from FlowCrisp&apos;s MCP server (
            <code>/api/mcp</code>), external REST API (<code>/v2/*</code>), and
            any third-party AI agents. You may not use FlowCrisp to publish
            spam, illegal content, copyright-infringing material, or automated
            abuse. We reserve the right to suspend accounts that violate
            platform policies or abuse API limits.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            6. Service Availability &amp; Limitation of Liability
          </h2>
          <p>
            FlowCrisp is provided &ldquo;as is&rdquo; and &ldquo;as
            available.&rdquo; Third-party API changes or outages (Meta, YouTube,
            payment gateways) may temporarily affect publishing. To the maximum
            extent permitted by law, FlowCrisp&apos;s aggregate liability is
            limited to the fees you paid to FlowCrisp in the 30 days preceding
            any claim.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">7. Contact</h2>
          <p>
            Questions about these Terms? Contact{" "}
            <a
              href="mailto:support@flowcrisp.com"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              support@flowcrisp.com
            </a>
            .
          </p>
        </section>

        <div className="border-t border-zinc-800 pt-6 flex items-center justify-between text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} FlowCrisp (flowcrisp.com)</span>
          <Link href="/privacy" className="text-indigo-400 hover:underline">
            Privacy Policy →
          </Link>
        </div>
      </main>
    </div>
  );
}
