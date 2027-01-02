import Link from "next/link";

export function MarketingFooter() {
  return (
    <footer className="on-ink bg-ink py-14 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5 select-none">
              <img
                src="/logo.png"
                alt="FlowCrisp"
                className="h-8 w-8 rounded-lg object-cover"
              />
              <span className="font-display text-base font-bold tracking-tight text-zinc-100">
                FlowCrisp
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              AI-native SaaS suite built for creators, agencies, businesses &amp;
              autonomous AI agents.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Apps
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/social" className="hover:text-zinc-100 transition">
                  FlowCrisp Social
                </Link>
              </li>
              <li>
                <Link href="/whatsapp" className="hover:text-zinc-100 transition">
                  FlowCrisp WhatsApp
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-zinc-100 transition">
                  Pricing &amp; All-Access
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Developers &amp; AI
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/#ai-control" className="hover:text-zinc-100 transition">
                  Unified MCP Server (38 Tools)
                </Link>
              </li>
              <li>
                <Link href="/llms.txt" className="hover:text-zinc-100 transition">
                  llms.txt Agent Manifest
                </Link>
              </li>
              <li>
                <Link href="/api/openapi.json" className="hover:text-zinc-100 transition">
                  OpenAPI 3.1 Spec
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Support &amp; Legal
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/support?type=support" className="hover:text-zinc-100 transition">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <a href="mailto:support@flowcrisp.com" className="hover:text-zinc-100 transition">
                  support@flowcrisp.com
                </a>
              </li>
              <li>
                <Link href="/support?type=feature_request" className="hover:text-zinc-100 transition">
                  Request a Feature
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-zinc-100 transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-zinc-100 transition">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-zinc-100 transition">
                  Refund &amp; Cancellation Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-zinc-800/80 pt-6 text-sm text-zinc-500">
          <span>
            © {new Date().getFullYear()} FlowCrisp (flowcrisp.com). All rights reserved.
          </span>
          <span>38 Live MCP Tools (IG, FB &amp; WhatsApp) • Official Meta &amp; YouTube APIs</span>
        </div>
      </div>
    </footer>
  );
}
