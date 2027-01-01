import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy — FlowCrisp",
  description:
    "Refund, cancellation, and subscription billing policy for FlowCrisp (https://flowcrisp.com).",
};

export default function RefundPolicyPage() {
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
            Billing &amp; Compliance
          </p>
          <h1 className="mt-1 text-3xl font-bold text-zinc-100">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="mt-2 text-xs text-zinc-400">
            Effective Date: December 10, 2026 • Domain: https://flowcrisp.com • Support: support@flowcrisp.com
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            1. Digital SaaS Delivery &amp; Subscription Access
          </h2>
          <p>
            <strong>FlowCrisp</strong> (<strong>https://flowcrisp.com</strong>) is a cloud-based
            Software-as-a-Service (SaaS) platform providing authorized social media scheduling,
            official Meta WhatsApp Cloud API management, and unified MCP
            developer tools. Paid plans (Standalone Single-App Plans, Custom Bundles, FlowCrisp
            All-Access, and Agency Unlimited) are provisioned digitally and activated immediately upon
            successful payment confirmation. No physical goods are shipped.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            2. Cancellation Policy
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              FlowCrisp paid plans are billed in 30-day cycles with <strong>no long-term lock-in</strong>.
            </li>
            <li>
              You may choose not to renew or request cancellation at any time before your next billing
              date by visiting{" "}
              <Link href="/app?tab=billing" className="text-indigo-400 underline">
                Plans &amp; Billing
              </Link>{" "}
              or contacting{" "}
              <a href="mailto:support@flowcrisp.com" className="text-indigo-400 underline">
                support@flowcrisp.com
              </a>
              .
            </li>
            <li>
              Upon cancellation or expiration, you retain access to your paid features until the end
              of your active 30-day billing period, after which your workspace automatically reverts
              to the Starter Sandbox tier without deleting your saved configuration.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            3. Refund Eligibility &amp; Processing Timeline
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>7-Day Technical / Billing Refund Window:</strong> If you experience a duplicate
              charge, accidental purchase, or a verified platform technical defect that prevents you
              from using your subscribed FlowCrisp app, you may request a full refund within{" "}
              <strong>7 calendar days</strong> of the payment date.
            </li>
            <li>
              <strong>Non-Refundable Third-Party Fees:</strong> Any direct conversation charges billed
              separately by Meta for WhatsApp Cloud API messages are governed by Meta&apos;s billing
              terms (FlowCrisp charges 0% markup on Meta rates).
            </li>
            <li>
              <strong>Processing Time:</strong> Approved refunds are initiated within{" "}
              <strong>2 business days</strong> and credited back to your original payment method
              (UPI, Card, or Bank Account via Razorpay or Stripe) within{" "}
              <strong>5–7 business days</strong> depending on your bank or card issuer.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-100">
            4. How to Request a Refund or Billing Assistance
          </h2>
          <p>
            To request a refund or cancellation, email{" "}
            <a href="mailto:support@flowcrisp.com" className="text-indigo-400 underline">
              support@flowcrisp.com
            </a>{" "}
            or submit a billing ticket at{" "}
            <Link href="/support?type=support" className="text-indigo-400 underline">
              https://flowcrisp.com/support
            </Link>{" "}
            with your account email address, payment date, and Razorpay/Stripe order reference. Our
            support desk responds within 24–48 business hours.
          </p>
        </section>

        <div className="border-t border-zinc-800 pt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
          <span>© {new Date().getFullYear()} FlowCrisp (https://flowcrisp.com)</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-zinc-100 underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-zinc-100 underline">
              Terms of Service
            </Link>
            <Link href="/support" className="hover:text-zinc-100 underline">
              Contact &amp; Support
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
