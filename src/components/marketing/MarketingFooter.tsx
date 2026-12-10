import Link from "next/link";

export function MarketingFooter() {
  return (
    <footer className="border-t border-zinc-800/80 bg-zinc-950 py-14 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5 select-none">
              <img
                src="/logo.png"
                alt="FlowCrisp"
                className="h-8 w-8 rounded-lg object-cover"
              />
              <span className="text-base font-bold tracking-tight text-white">
                FlowCrisp
              </span>
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              AI-native SaaS suite built for creators, agencies, businesses &amp;
              autonomous AI agents.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Apps
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-zinc-400">
              <li>
                <Link href="/social" className="hover:text-white transition">
                  FlowCrisp Social
                </Link>
              </li>
              <li>
                <Link href="/whatsapp" className="hover:text-white transition">
                  FlowCrisp WhatsApp
                </Link>
              </li>
              <li>
                <Link href="/carousel" className="hover:text-white transition">
                  AI Carousel Studio
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-white transition">
                  Pricing &amp; All-Access
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Developers &amp; AI
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-zinc-400">
              <li>
                <Link href="/#ai-control" className="hover:text-white transition">
                  Unified MCP Server (32 Tools)
                </Link>
              </li>
              <li>
                <Link href="/llms.txt" className="hover:text-white transition">
                  llms.txt Agent Manifest
                </Link>
              </li>
              <li>
                <Link href="/api/openapi.json" className="hover:text-white transition">
                  OpenAPI 3.1 Spec
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Support &amp; Legal
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-zinc-400">
              <li>
                <Link href="/support?type=support" className="hover:text-white transition">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <a href="mailto:support@flowcrisp.com" className="hover:text-white transition">
                  support@flowcrisp.com
                </a>
              </li>
              <li>
                <Link href="/support?type=feature_request" className="hover:text-white transition">
                  Request a Feature
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-white transition">
                  Refund &amp; Cancellation Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-zinc-800/80 pt-6 text-xs text-zinc-500">
          <span>
            © {new Date().getFullYear()} FlowCrisp (flowcrisp.com). All rights reserved.
          </span>
          <span>32 Live MCP Tools • Official Meta &amp; YouTube APIs</span>
        </div>
      </div>
    </footer>
  );
}
