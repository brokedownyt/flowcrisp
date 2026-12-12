import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles, ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — FlowCrisp",
  description:
    "How FlowCrisp collects, uses, stores, and protects your account, social media OAuth tokens, and API data.",
};

export default function PrivacyPolicyPage() {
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
            <span className="text-sm font-bold text-white">FlowCrisp</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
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
          <h1 className="mt-1 text-3xl font-bold text-white">Privacy Policy</h1>
          <p className="mt-2 text-xs text-zinc-400">
            Effective Date: December 11, 2026 • Domain: https://flowcrisp.com
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">1. Overview</h2>
          <p>
            FlowCrisp (&ldquo;FlowCrisp&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or
            &ldquo;us&rdquo;) operates the multi-app AI &amp; social platform at{" "}
            <strong>https://flowcrisp.com</strong>, including{" "}
            <strong>FlowCrisp Social</strong>,{" "}
            <strong>FlowCrisp WhatsApp</strong>,{" "}
            <strong>AI Carousel &amp; Visual Studio</strong>, our Model Context
            Protocol (MCP) server, and our REST APIs (for Instagram, Facebook
            Pages, WhatsApp Cloud API, and Carousel Studio). This Privacy Policy
            explains what information we collect, how we use it, and how you can
            delete your data at any time.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            2. Information We Collect
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Account Information:</strong> Your name, email address,
              and salted/hashed password (using cryptographic scrypt) when you
              register for FlowCrisp.
            </li>
            <li>
              <strong>Connected Social Accounts (OAuth 2.0):</strong> When you
              connect Instagram, Facebook Pages, or YouTube channels, we store
              your platform account identifiers, usernames, display names,
              profile avatars, and OAuth access/refresh tokens solely to publish
              and schedule content you explicitly request.
            </li>
            <li>
              <strong>Content &amp; Scheduling Data:</strong> Captions, titles,
              media URLs, uploaded media assets, and scheduled timestamps
              created through the FlowCrisp web dashboard (and, for supported
              non-YouTube platforms such as Instagram, Facebook Pages, and
              WhatsApp, via our REST API or MCP tools).
            </li>
            <li>
              <strong>Billing Information:</strong> Subscriptions and payments
              are processed securely by <strong>Stripe</strong> and{" "}
              <strong>Razorpay</strong>. FlowCrisp does not store raw credit
              card numbers, CVV codes, or banking credentials.
            </li>
            <li>
              <strong>API &amp; MCP Usage Logs:</strong> Timestamps of API key
              usage and post publishing status for quota tracking and debugging.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            3. Google API Services User Data Policy (YouTube Integration)
          </h2>
          <p>
            FlowCrisp&apos;s use and transfer to any other app of information
            received from Google APIs adheres to the{" "}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements. Specifically:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Mandatory User Approval &amp; No YouTube API Proxy (Section III.I.15 Compliance):</strong>{" "}
              FlowCrisp&apos;s MCP server (<code>/api/mcp</code>) and external
              REST API (<code>/v2/*</code>) do <strong>not</strong> expose
              YouTube API data (such as YouTube comments, channel analytics, or
              audits) and do <strong>not</strong> perform automatic or
              unattended uploads, posts, or replies on YouTube. If an external
              workflow or AI tool prepares a YouTube video submission via
              FlowCrisp, it is stored strictly as a local{" "}
              <strong>Pending Approval</strong> draft inside FlowCrisp&apos;s
              database and <strong>never</strong> calls YouTube API Services
              until the authenticated channel owner manually reviews the video
              details and explicitly clicks <strong>Approve</strong> inside the
              FlowCrisp web dashboard (<code>https://flowcrisp.com/app</code>).
            </li>
            <li>
              We request YouTube Data API permissions strictly to list your
              connected channel metadata and upload/publish videos or Shorts
              that you explicitly create and trigger inside the FlowCrisp web
              dashboard.
            </li>
            <li>
              We never sell Google user data, never use it for advertising, and
              never use Google/YouTube user data to train generalized AI or ML
              models.
            </li>
            <li>
              FlowCrisp uses YouTube API Services. By using FlowCrisp&apos;s
              YouTube integration, your use is also subject to the{" "}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 underline hover:text-indigo-300"
              >
                Google Privacy Policy
              </a>
              .
            </li>
            <li>
              You may revoke FlowCrisp&apos;s access at any time from your{" "}
              <a
                href="https://myaccount.google.com/permissions"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 underline hover:text-indigo-300"
              >
                Google Account Security Settings
              </a>{" "}
              or by disconnecting the channel inside FlowCrisp.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            4. Meta Platform Data (Instagram &amp; Facebook)
          </h2>
          <p>
            When you connect an Instagram Business/Creator account or Facebook
            Page via Meta OAuth, we access only the permissions you grant to
            publish posts, Reels, Stories, and Carousels on your behalf. We do
            not sell, rent, or transfer Meta platform data to third-party data
            brokers.
          </p>
        </section>

        <section id="data-deletion" className="space-y-3 scroll-mt-10">
          <h2 className="text-lg font-semibold text-white">
            5. Data Retention &amp; Deletion Instructions
          </h2>
          <p>
            You can disconnect any social account, revoke API keys, or delete
            scheduled posts directly from your FlowCrisp dashboard at any time,
            which immediately removes associated OAuth tokens from our database.
          </p>
          <p>
            To request complete deletion of your FlowCrisp account and all
            associated records (including Meta/Google OAuth tokens, media
            uploads, and post history), email{" "}
            <a
              href="mailto:support@flowcrisp.com"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              support@flowcrisp.com
            </a>{" "}
            from your registered email address with the subject{" "}
            <strong>&ldquo;Data Deletion Request&rdquo;</strong>. All requests
            are completed within 7 business days.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">6. Security</h2>
          <p>
            We protect your data using HTTPS/TLS encryption in transit,
            HTTP-only signed session cookies, cryptographic password hashing,
            and strict per-user tenant isolation across all REST and MCP
            endpoints.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">7. Contact Us</h2>
          <p>
            For privacy questions or data deletion requests, contact us at{" "}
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
          <Link href="/terms" className="text-indigo-400 hover:underline">
            Terms of Service →
          </Link>
        </div>
      </main>
    </div>
  );
}
