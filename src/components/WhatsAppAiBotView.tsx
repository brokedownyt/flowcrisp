"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Loader2,
  Play,
  Save,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from "lucide-react";

interface WaAiBotConfig {
  waAccountId: string;
  enabled: boolean;
  provider: "openai" | "gemini";
  model: string;
  hasAccountApiKey: boolean;
  hasGlobalApiKey: boolean;
  systemPrompt: string;
  handoffKeywords: string;
  handoffMessage: string;
}

const B2B_STARTER_PROMPT = `Role: Official Wholesale & Dealer Desk Assistant.
Business Hours: Mon-Sat, 10:00 AM - 7:00 PM.
Products & Catalogue:
- We supply wholesale B2B orders, dealer packs, and bulk corporate supplies.
- Minimum Order Quantity (MOQ): 25 units per SKU (mixed cartons available for verified dealers).
- Dispatch Time: 24-48 hours after payment confirmation via insured courier / freight.
- GST / Tax Invoice provided on all B2B orders.
How to handle inquiries:
- If a customer asks for pricing or catalogue, ask for their city, business name, and approximate quantity so our desk can share the exact dealer rate sheet.
- If a customer asks about order tracking or invoice issues, ask for their Order ID or Invoice Number.
- If they want to speak to a human manager or sales rep, tell them to reply "HUMAN".`;

export function WhatsAppAiBotView({
  accountId,
  onNotice,
}: {
  accountId: string;
  onNotice: (n: { type: "success" | "error"; text: string }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<WaAiBotConfig | null>(null);

  const [enabled, setEnabled] = useState(false);
  const [provider, setProvider] = useState<"openai" | "gemini">("openai");
  const [model, setModel] = useState("gpt-4o-mini");
  const [apiKey, setApiKey] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [handoffKeywords, setHandoffKeywords] = useState(
    "agent,human,support,manager,call me,talk to human"
  );
  const [handoffMessage, setHandoffMessage] = useState(
    "Got it! I have notified a human specialist from our team — they will reply shortly."
  );

  // Simulator
  const [simMessage, setSimMessage] = useState(
    "Hi, what is your MOQ and dispatch time for wholesale dealers?"
  );
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<{
    action: string;
    providerUsed?: string;
    replyText?: string;
    reason?: string;
  } | null>(null);

  const loadConfig = useCallback(async () => {
    if (!accountId) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/v2/whatsapp/ai-bot?accountId=${encodeURIComponent(accountId)}`
      );
      const data = await res.json();
      if (res.ok && data.config) {
        const c = data.config as WaAiBotConfig;
        setConfig(c);
        setEnabled(c.enabled);
        setProvider(c.provider);
        setModel(c.model);
        setSystemPrompt(c.systemPrompt);
        setHandoffKeywords(c.handoffKeywords);
        setHandoffMessage(c.handoffMessage);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId) return;
    setSaving(true);
    try {
      const res = await fetch("/v2/whatsapp/ai-bot", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          enabled,
          provider,
          model,
          apiKey: apiKey.trim() || undefined,
          systemPrompt,
          handoffKeywords,
          handoffMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save AI Chatbot settings");
      setConfig(data.config);
      setApiKey("");
      onNotice({
        type: "success",
        text: enabled
          ? "AI Smart Chatbot saved & ACTIVE inside 24h free window!"
          : "AI Smart Chatbot settings saved (currently paused).",
      });
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Save failed",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId || !simMessage.trim()) return;
    setSimLoading(true);
    setSimResult(null);
    try {
      const res = await fetch("/v2/whatsapp/ai-bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          message: simMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Simulation failed");
      setSimResult(data.simulation);
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Simulation error",
      });
    } finally {
      setSimLoading(false);
    }
  };

  if (!accountId) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-xs text-zinc-400">
        Connect a WhatsApp Business number first to configure your AI Smart Chatbot.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left 7 cols: Configuration Form */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30">
              <Bot className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                AI Smart Chatbot (24h Free Service Window)
              </h3>
              <p className="text-[11px] text-zinc-400">
                Runs automatically when no keyword rule matches — 0% Meta charge on service replies.
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
            <span className={enabled ? "text-emerald-300" : "text-zinc-400"}>
              {enabled ? "Chatbot ACTIVE" : "Chatbot Paused"}
            </span>
          </label>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center text-xs text-zinc-400 gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading AI Chatbot config...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                  LLM Provider
                </label>
                <select
                  value={provider}
                  onChange={(e) => {
                    const p = e.target.value as "openai" | "gemini";
                    setProvider(p);
                    setModel(p === "gemini" ? "gemini-2.0-flash" : "gpt-4o-mini");
                  }}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                >
                  <option value="openai">OpenAI (GPT-4o-mini / GPT-4.1-mini)</option>
                  <option value="gemini">Google Gemini (Gemini 2.0 / 2.5 Flash)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                  Model Name
                </label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={provider === "gemini" ? "gemini-2.0-flash" : "gpt-4o-mini"}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-zinc-300">
                  API Key (Optional BYOK — leave blank to use workspace key)
                </label>
                <span className="text-[10px] text-emerald-400">
                  {config?.hasAccountApiKey
                    ? "✓ Account key saved"
                    : config?.hasGlobalApiKey
                    ? "✓ Global workspace key active"
                    : "Knowledge-base fallback active"}
                </span>
              </div>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  config?.hasAccountApiKey
                    ? "•••••••••••••••• (enter new key to replace)"
                    : provider === "gemini"
                    ? "AIza... (optional)"
                    : "sk-... (optional)"
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-[11px] font-semibold text-zinc-300">
                  Business Knowledge Base, FAQ &amp; Catalogue Prompt
                </label>
                <button
                  type="button"
                  onClick={() => setSystemPrompt(B2B_STARTER_PROMPT)}
                  className="inline-flex items-center gap-1 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-300 hover:bg-indigo-500/20"
                >
                  <Sparkles className="h-3 w-3" /> Load B2B Wholesale Starter
                </button>
              </div>
              <textarea
                rows={7}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Paste your product catalogue, pricing, MOQ, business hours, delivery policy, and FAQs..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                  Human Handoff Trigger Keywords
                </label>
                <input
                  type="text"
                  value={handoffKeywords}
                  onChange={(e) => setHandoffKeywords(e.target.value)}
                  placeholder="agent,human,support,manager,call me"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                />
                <p className="mt-1 text-[10px] text-zinc-500">
                  When matched, AI auto-pauses for that contact &amp; adds #human-handoff tag.
                </p>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                  Human Handoff Auto-Reply
                </label>
                <input
                  type="text"
                  value={handoffMessage}
                  onChange={(e) => setHandoffMessage(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50 transition"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save AI Smart Chatbot Settings
            </button>
          </>
        )}
      </form>

      {/* Right 5 cols: Live Dry-Run Simulator */}
      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Play className="h-4 w-4 text-emerald-400" />
            <h4 className="text-sm font-bold text-white">
              Live Chatbot &amp; Handoff Simulator
            </h4>
          </div>
          <p className="text-xs text-zinc-400">
            Save your prompt on the left, then test any customer message here before going live. No WhatsApp message is sent.
          </p>

          <form onSubmit={handleSimulate} className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                "What is your MOQ and dispatch time?",
                "Can you send the wholesale price list?",
                "I want to talk to a human manager",
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setSimMessage(sample)}
                  className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-300 hover:border-zinc-700 hover:text-white"
                >
                  {sample}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={simMessage}
              onChange={(e) => setSimMessage(e.target.value)}
              placeholder="Type a simulated customer WhatsApp message..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={simLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
            >
              {simLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Run Dry-Run Simulation
            </button>
          </form>

          {simResult && (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${
                    simResult.action === "handoff"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {simResult.action === "handoff" ? (
                    <>
                      <UserCheck className="h-3 w-3" /> HUMAN HANDOFF TRIGGERED
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> AI REPLY
                    </>
                  )}
                </span>
                {simResult.providerUsed && (
                  <span className="font-mono text-[10px] text-zinc-400">
                    {simResult.providerUsed}
                  </span>
                )}
              </div>
              <p className="whitespace-pre-wrap text-xs text-zinc-100 leading-relaxed">
                {simResult.replyText || simResult.reason || "No reply generated."}
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 text-[11px] text-zinc-400 space-y-1.5">
          <p className="font-semibold text-zinc-200 flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 text-emerald-400" />
            Reply Priority Order (Built-In Safety)
          </p>
          <p>1. <strong>STOP / Opt-Out Guard</strong> — always unsubscribes first.</p>
          <p>2. <strong>Exact Keyword Rules</strong> — instant deterministic replies (e.g., CATALOGUE).</p>
          <p>3. <strong>AI Smart Chatbot</strong> — handles open-ended FAQ/pricing questions inside 24h free window, and auto-pauses on Human Handoff.</p>
        </div>
      </div>
    </div>
  );
}
