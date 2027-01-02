import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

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
            Legal &amp; Compliance
          </p>
          <h1 className="mt-1 text-3xl font-bold text-zinc-100">Privacy Policy</h1>
          <p className="mt-2 text-xs text-zinc-400">
            Effective Date: January 2, 2027 • Domain: https://flowcrisp.com
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">1. Overview</h2>
          <p>
            FlowCrisp (&ldquo;FlowCrisp&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or
            &ldquo;us&rdquo;) operates the multi-app AI &amp; social platform at{" "}
            <strong>https://flowcrisp.com</strong>, including{" "}
            <strong>FlowCrisp Social</strong>,{" "}
            <strong>FlowCrisp WhatsApp</strong>, our Model Context Protocol
            (MCP) server, and our REST APIs (for Instagram, Facebook Pages, and
            WhatsApp Cloud API). This Privacy Policy explains what information
            we collect, how we use it, and how you can delete your data at any
            time.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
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
              profile avatars, and OAuth access/refresh tokens solely to provide
              the features you explicitly request.
            </li>
            <li>
              <strong>Content &amp; Scheduling Data:</strong> Captions, titles,
              media URLs, uploaded media assets, and scheduled timestamps
              created through the FlowCrisp web dashboard (and, strictly for
              supported non-YouTube platforms such as Instagram, Facebook Pages,
              and WhatsApp, via our REST API or MCP tools).
            </li>
            <li>
              <strong>Billing Information:</strong> Subscriptions and payments
              are processed securely by <strong>Stripe</strong> and{" "}
              <strong>Razorpay</strong>. FlowCrisp does not store raw credit
              card numbers, CVV codes, or banking credentials.
            </li>
            <li>
              <strong>API &amp; MCP Usage Logs:</strong> Timestamps of API key
              usage and publishing status for quota tracking and debugging.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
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
              <strong>
                Strict Web-Dashboard-Only Isolation &amp; No External API/MCP
                Access (Section III.I.15 Compliance):
              </strong>{" "}
              FlowCrisp&apos;s MCP server (<code>/api/mcp</code>) and external
              REST API (<code>/v2/*</code>) do <strong>not</strong> support
              YouTube in any capacity. Server-side guards strictly reject any
              MCP tool call, external REST API request, or third-party AI agent
              attempt targeting YouTube accounts, YouTube API data, or YouTube
              uploads/actions. All YouTube features operate exclusively inside
              the authenticated FlowCrisp web dashboard (
              <code>https://flowcrisp.com/app</code>) initiated directly by the
              signed-in channel owner.
            </li>
            <li>
              <strong>Authorized YouTube API Services Only:</strong> We request
              YouTube Data API permissions strictly to display your connected
              channel metadata, show unmodified native YouTube Data API v3
              statistics and comments inside the FlowCrisp web dashboard, and
              upload/publish videos or Shorts that you explicitly create and
              confirm inside the web dashboard. We do not scrape YouTube, do not
              download or import YouTube audiovisual content, and do not create
              scores, estimates or other derived metrics from YouTube API Data.
            </li>
            <li>
              <strong>Optional YouTube Total:</strong> Only if you confirm that
              all your connected YouTube channels belong to you, your dashboard
              adds up their view counts. The total is marked as added up by
              FlowCrisp, is never mixed with other platforms, is not stored,
              and only you can see it. You can hide it again at any time.
            </li>
            <li>
              <strong>Optional YouTube History:</strong> Only if you turn it on
              in Analytics, FlowCrisp saves the view and subscriber counts that
              YouTube reports for your connected channels once a day, so you can
              look back at them. Only you can see this history. We confirm your
              channel authorization daily, and the history is deleted when you
              turn it off, disconnect the channel, or within 7 days after the
              authorization stops working. To remind you about quiet channels we
              also keep the date of your latest public video, refreshed daily.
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
          <h2 className="text-lg font-semibold text-zinc-100">
            4. Meta Platform Data (Instagram, Facebook &amp; WhatsApp)
          </h2>
          <p>
            When you connect an Instagram Business/Creator account, Facebook
            Page, or WhatsApp Business Cloud API number via Meta OAuth, we
            access only the permissions you grant to publish posts, Reels,
            Stories, and Carousels or send/receive WhatsApp Business messages on
            your behalf. We do not sell, rent, or transfer Meta platform data to
            third-party data brokers.
          </p>
          <p>
            If you grant the Instagram insights permission, we also read the view
            counts of your own recent Instagram posts and Reels. We use them only
            to show you views, engagement rates, and top posts for the accounts
            you connected, in your dashboard and through your own API key.
          </p>
          <p>
            For the Growth chart in Analytics, we save the view counts of your
            recent Instagram and Facebook posts and the follower count of the
            connected account, refreshed daily. Only you can see this history,
            and it is deleted when you disconnect the account or delete your
            FlowCrisp account.
          </p>
        </section>

        <section id="data-deletion" className="space-y-3 scroll-mt-10">
          <h2 className="text-lg font-semibold text-zinc-100">
            5. Data Retention &amp; Deletion Instructions
          </h2>
          <p>
            You can disconnect any social account, revoke API keys, or delete
            scheduled posts directly from your FlowCrisp dashboard at any time.
            Disconnecting a YouTube channel inside FlowCrisp immediately revokes
            and removes its Google OAuth tokens and immediately deletes all
            associated stored and cached YouTube data (including locally stored
            YouTube post records and YouTube Explorer search history) from our
            database.
          </p>
          <p>
            When you revoke FlowCrisp&apos;s access via{" "}
            <a
              href="https://myaccount.google.com/permissions"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              Google Account Security Settings
            </a>
            , disconnect your channel, delete your account, or submit a data
            deletion request by emailing{" "}
            <a
              href="mailto:support@flowcrisp.com"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              support@flowcrisp.com
            </a>{" "}
            from your registered email address with the subject{" "}
            <strong>&ldquo;Data Deletion Request&rdquo;</strong>, FlowCrisp
            deletes all stored Authorized Data and user data (including
            Google/Meta OAuth tokens, cached/stored YouTube data, media uploads,
            and post history) as soon as possible and strictly{" "}
            <strong>within 7 calendar days</strong>.
          </p>
          <p className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-zinc-200">
            <strong>Important Notice Regarding YouTube Data:</strong> Deleting
            your FlowCrisp account, disconnecting your YouTube channel, or
            deleting data stored by FlowCrisp does <strong>not</strong> delete
            or affect any videos, comments, or other data stored on YouTube
            itself. To delete videos, comments, or data stored on YouTube, you
            must use YouTube directly (
            <a
              href="https://www.youtube.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              youtube.com
            </a>{" "}
            / YouTube Studio) or an authorized client that supports deletion on
            YouTube.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">6. Security</h2>
          <p>
            We protect your data using HTTPS/TLS encryption in transit,
            HTTP-only signed session cookies, cryptographic password hashing,
            and strict per-user tenant isolation across all REST and MCP
            endpoints.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">7. Contact Us</h2>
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
