"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Inbox,
  Link2,
  Loader2,
  Megaphone,
  MessageCircle,
  Plus,
  RefreshCw,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Webhook,
} from "lucide-react";
import {
  WhatsAppBroadcastsView,
  WhatsAppTeamChatView,
} from "@/components/WhatsAppPhase2Views";
import { WhatsAppAiBotView } from "@/components/WhatsAppAiBotView";

interface WaAccount {
  id: string;
  displayName: string;
  phoneNumber: string;
  phoneNumberId: string;
  wabaId: string;
  coexistence: boolean;
  forwardWebhookUrl: string;
  hasForwardSecret: boolean;
  autoreplyEnabled: boolean;
  status: string;
  tokenPreview: string;
  createdAt: string;
}

interface WaTemplate {
  id: string;
  name: string;
  language: string;
  status: string;
  category: string;
  components: Array<Record<string, unknown>>;
}

interface WaMessage {
  id: string;
  waAccountId: string;
  metaMsgId: string | null;
  direction: "inbound" | "outbound";
  phone: string;
  contactName: string | null;
  contactOptOut: boolean;
  type: string;
  templateName: string | null;
  body: string;
  status: string;
  error: string | null;
  createdAt: string;
}

interface WaRule {
  id: string;
  waAccountId: string;
  keyword: string;
  replyText: string;
  enabled: boolean;
  createdAt: string;
}

interface StarterTemplatePreset {
  name: string;
  category: "UTILITY" | "MARKETING";
  language: string;
  headerText: string;
  bodyText: string;
  footerText: string;
  bodyExamples: string[];
}

const B2B_STARTER_PACK: StarterTemplatePreset[] = [
  {
    name: "wholesale_catalogue_share",
    category: "MARKETING",
    language: "en_US",
    headerText: "Latest Wholesale Product Catalogue",
    bodyText:
      "Hello {{1}}, thank you for connecting with our wholesale desk. Our updated {{2}} catalogue and dealer price sheet are ready for review. Reply CATALOGUE anytime to receive the latest PDF.",
    footerText: "Reply STOP to opt out of promotional updates",
    bodyExamples: ["Alex", "2026"],
  },
  {
    name: "order_dispatch_update",
    category: "UTILITY",
    language: "en_US",
    headerText: "Order Dispatch Update",
    bodyText:
      "Hi {{1}}, your wholesale order #{{2}} has been dispatched via {{3}}. Tracking reference: {{4}}. Please let us know once received.",
    footerText: "Automated order notification",
    bodyExamples: ["Alex", "ORD-1042", "Express Freight", "TRK88921"],
  },
  {
    name: "invoice_payment_reminder",
    category: "UTILITY",
    language: "en_US",
    headerText: "Invoice Reminder",
    bodyText:
      "Hello {{1}}, this is a friendly reminder regarding Invoice #{{2}} for {{3}}, due on {{4}}. Please share payment confirmation once processed.",
    footerText: "Accounts & Billing Desk",
    bodyExamples: ["Alex", "INV-2091", "$1,450", "Dec 20"],
  },
  {
    name: "dealer_quote_followup",
    category: "MARKETING",
    language: "en_US",
    headerText: "Wholesale Quote Follow-Up",
    bodyText:
      "Hi {{1}}, checking in on the bulk quote #{{2}} we shared for {{3}}. Let us know if you need revised quantities or sample pricing.",
    footerText: "Reply STOP to opt out",
    bodyExamples: ["Alex", "QT-518", "LED Panel Assortment"],
  },
];

type SubTab =
  | "connect"
  | "chat"
  | "broadcasts"
  | "aibot"
  | "templates"
  | "inbox"
  | "automation";

declare global {
  interface Window {
    FB?: {
      init: (params: Record<string, unknown>) => void;
      login: (
        cb: (resp: { authResponse?: { code?: string } }) => void,
        opts: Record<string, unknown>
      ) => void;
    };
  }
}

export default function WhatsAppPanel({
  appUrl,
  metaAppId,
  whatsappConfigId,
  whatsappWebhookVerifyToken,
  isAdmin,
}: {
  appUrl: string;
  metaAppId?: string;
  whatsappConfigId?: string;
  whatsappWebhookVerifyToken?: string;
  isAdmin: boolean;
}) {
  const [subTab, setSubTab] = useState<SubTab>("connect");
  const [accounts, setAccounts] = useState<WaAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Manual connect form
  const [manualForm, setManualForm] = useState({
    displayName: "",
    phoneNumber: "",
    phoneNumberId: "",
    wabaId: "",
    accessToken: "",
    coexistence: true,
  });
  const [savingAccount, setSavingAccount] = useState(false);
  const [launchingEmbedded, setLaunchingEmbedded] = useState(false);

  // Templates state
  const [templates, setTemplates] = useState<WaTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [tplForm, setTplForm] = useState({
    name: "",
    category: "UTILITY" as "UTILITY" | "MARKETING" | "AUTHENTICATION",
    language: "en_US",
    headerText: "",
    bodyText: "",
    footerText: "",
    bodyExamplesCsv: "",
  });
  const [creatingTemplate, setCreatingTemplate] = useState(false);
  const [showStarterPack, setShowStarterPack] = useState(false);

  // Test sender + Inbox state
  const [messages, setMessages] = useState<WaMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [phoneFilter, setPhoneFilter] = useState("");
  const [sendForm, setSendForm] = useState({
    to: "",
    type: "text" as "text" | "template" | "image" | "document",
    text: "",
    templateName: "",
    languageCode: "en_US",
    bodyParamsCsv: "",
    mediaUrl: "",
    caption: "",
    filename: "",
    category: "UTILITY" as "UTILITY" | "MARKETING",
  });
  const [sendingMsg, setSendingMsg] = useState(false);

  // Automation (Auto-reply rules + CRM forwarder)
  const [rules, setRules] = useState<WaRule[]>([]);
  const [ruleForm, setRuleForm] = useState({ keyword: "", replyText: "" });
  const [savingRule, setSavingRule] = useState(false);
  const [forwardForm, setForwardForm] = useState({
    forwardWebhookUrl: "",
    forwardWebhookSecret: "",
    autoreplyEnabled: true,
  });
  const [savingForward, setSavingForward] = useState(false);
  const [testingForward, setTestingForward] = useState(false);

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === selectedAccountId) || null,
    [accounts, selectedAccountId]
  );

  const webhookUrl = `${(appUrl || "https://flowcrisp.com").replace(
    /\/+$/,
    ""
  )}/api/webhooks/whatsapp`;

  const flash = useCallback((type: "success" | "error", text: string) => {
    setNotice({ type, text });
  }, []);

  const copyText = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const applyAccountForwardDefaults = useCallback((acc: WaAccount | undefined) => {
    if (!acc) return;
    setForwardForm({
      forwardWebhookUrl: acc.forwardWebhookUrl || "",
      forwardWebhookSecret: "",
      autoreplyEnabled: acc.autoreplyEnabled,
    });
  }, []);

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    try {
      const res = await fetch("/v2/whatsapp/accounts");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load WhatsApp accounts");
      const items: WaAccount[] = data.items || [];
      setAccounts(items);
      setSelectedAccountId((prev) => {
        const nextId =
          prev && items.some((a) => a.id === prev) ? prev : items[0]?.id || "";
        const nextAcc = items.find((a) => a.id === nextId);
        applyAccountForwardDefaults(nextAcc);
        return nextId;
      });
    } catch (err) {
      flash(
        "error",
        err instanceof Error ? err.message : "Failed to load WhatsApp accounts"
      );
    } finally {
      setLoadingAccounts(false);
    }
  }, [flash, applyAccountForwardDefaults]);

  const loadMessages = useCallback(
    async (accId?: string, phone?: string) => {
      const targetAcc = accId ?? selectedAccountId;
      setLoadingMessages(true);
      try {
        const qs = new URLSearchParams({ limit: "60" });
        if (targetAcc) qs.set("accountId", targetAcc);
        if (phone && phone.trim()) qs.set("phone", phone.trim());
        const res = await fetch(`/v2/whatsapp/messages?${qs.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load messages");
        setMessages(data.items || []);
      } catch (err) {
        flash(
          "error",
          err instanceof Error ? err.message : "Failed to load messages"
        );
      } finally {
        setLoadingMessages(false);
      }
    },
    [selectedAccountId, flash]
  );

  const loadRules = useCallback(
    async (accId?: string) => {
      const targetAcc = accId ?? selectedAccountId;
      if (!targetAcc) {
        setRules([]);
        return;
      }
      try {
        const res = await fetch(
          `/v2/whatsapp/rules?accountId=${encodeURIComponent(targetAcc)}`
        );
        const data = await res.json();
        if (res.ok) setRules(data.items || []);
      } catch {
        // Non-fatal
      }
    },
    [selectedAccountId]
  );

  const syncTemplates = useCallback(
    async (accId?: string) => {
      const targetAcc = accId ?? selectedAccountId;
      if (!targetAcc) return;
      setLoadingTemplates(true);
      try {
        const res = await fetch(
          `/v2/whatsapp/templates?accountId=${encodeURIComponent(targetAcc)}`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to sync templates");
        setTemplates(data.items || []);
        flash("success", `Synced ${(data.items || []).length} templates from Meta.`);
      } catch (err) {
        flash(
          "error",
          err instanceof Error ? err.message : "Failed to sync templates"
        );
      } finally {
        setLoadingTemplates(false);
      }
    },
    [selectedAccountId, flash]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/v2/whatsapp/accounts");
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Failed to load WhatsApp accounts");
        const items: WaAccount[] = data.items || [];
        setAccounts(items);
        if (items[0]) {
          setSelectedAccountId(items[0].id);
          applyAccountForwardDefaults(items[0]);
        }
      } catch (err) {
        if (!cancelled) {
          flash(
            "error",
            err instanceof Error ? err.message : "Failed to load WhatsApp accounts"
          );
        }
      } finally {
        if (!cancelled) setLoadingAccounts(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [flash, applyAccountForwardDefaults]);

  useEffect(() => {
    if (!selectedAccountId) return;
    let cancelled = false;
    (async () => {
      try {
        const qs = new URLSearchParams({ limit: "60", accountId: selectedAccountId });
        if (phoneFilter.trim()) qs.set("phone", phoneFilter.trim());
        const [msgRes, ruleRes] = await Promise.all([
          fetch(`/v2/whatsapp/messages?${qs.toString()}`),
          fetch(`/v2/whatsapp/rules?accountId=${encodeURIComponent(selectedAccountId)}`),
        ]);
        if (cancelled) return;
        if (msgRes.ok) {
          const msgData = await msgRes.json();
          setMessages(msgData.items || []);
        }
        if (ruleRes.ok) {
          const ruleData = await ruleRes.json();
          setRules(ruleData.items || []);
        }
      } catch {
        // Ignore transient fetch errors on mount
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedAccountId, phoneFilter]);

  // 1-Click Meta Embedded Signup (Coexistence)
  async function handleEmbeddedSignup() {
    if (!metaAppId || !whatsappConfigId) {
      flash(
        "error",
        "Configure META_APP_ID and WHATSAPP_CONFIG_ID in Admin Panel → Settings first (or use Manual Connect below)."
      );
      return;
    }

    setLaunchingEmbedded(true);
    let sessionPhoneNumberId = "";
    let sessionWabaId = "";

    const sessionListener = (event: MessageEvent) => {
      if (
        event.origin !== "https://www.facebook.com" &&
        event.origin !== "https://web.facebook.com"
      ) {
        return;
      }
      try {
        const parsed =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (parsed?.type === "WA_EMBEDDED_SIGNUP" && parsed?.data) {
          if (parsed.data.phone_number_id) {
            sessionPhoneNumberId = String(parsed.data.phone_number_id);
          }
          if (parsed.data.waba_id) {
            sessionWabaId = String(parsed.data.waba_id);
          }
        }
      } catch {
        // Ignore non-JSON postMessages
      }
    };

    window.addEventListener("message", sessionListener);

    try {
      if (!window.FB) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://connect.facebook.net/en_US/sdk.js";
          script.async = true;
          script.defer = true;
          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error("Failed to load Meta Facebook JS SDK."));
          document.body.appendChild(script);
        });
      }

      if (!window.FB) {
        throw new Error("Meta SDK failed to initialize.");
      }

      window.FB.init({
        appId: metaAppId,
        autoLogAppEvents: true,
        xfbml: false,
        version: "v22.0",
      });

      window.FB.login(
        (response) => {
          const code = response?.authResponse?.code;
          if (!code) {
            window.removeEventListener("message", sessionListener);
            setLaunchingEmbedded(false);
            flash("error", "Meta Embedded Signup was cancelled or returned no code.");
            return;
          }

          void (async () => {
            try {
              const exRes = await fetch("/api/oauth/whatsapp/exchange", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  code,
                  phoneNumberId: sessionPhoneNumberId || undefined,
                  wabaId: sessionWabaId || undefined,
                  coexistence: true,
                }),
              });
              const exData = await exRes.json();
              if (!exRes.ok) {
                throw new Error(exData.error || "Failed to exchange WhatsApp code");
              }
              flash(
                "success",
                `Connected WhatsApp number (${exData.account?.displayName || exData.account?.phoneNumberId}) with Coexistence!`
              );
              await loadAccounts();
            } catch (err) {
              flash(
                "error",
                err instanceof Error ? err.message : "Embedded Signup exchange failed"
              );
            } finally {
              window.removeEventListener("message", sessionListener);
              setLaunchingEmbedded(false);
            }
          })();
        },
        {
          config_id: whatsappConfigId,
          response_type: "code",
          override_default_response_type: true,
          extras: {
            featureType: "whatsapp_business_app_onboarding",
            sessionInfoVersion: "3",
          },
        }
      );
    } catch (err) {
      window.removeEventListener("message", sessionListener);
      setLaunchingEmbedded(false);
      flash(
        "error",
        err instanceof Error ? err.message : "Could not launch Embedded Signup"
      );
    }
  }

  async function handleManualConnect(e: React.FormEvent) {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const res = await fetch("/v2/whatsapp/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(manualForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to connect number");
      flash("success", "WhatsApp Cloud API number connected!");
      setManualForm({
        displayName: "",
        phoneNumber: "",
        phoneNumberId: "",
        wabaId: "",
        accessToken: "",
        coexistence: true,
      });
      await loadAccounts();
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Connect failed");
    } finally {
      setSavingAccount(false);
    }
  }

  async function handleDeleteAccount(id: string) {
    if (!confirm("Disconnect this WhatsApp number and remove its stored token?")) {
      return;
    }
    const res = await fetch(`/v2/whatsapp/accounts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      flash("success", "WhatsApp number disconnected.");
      await loadAccounts();
    }
  }

  async function handleCreateTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAccountId) {
      flash("error", "Select a connected WhatsApp number first.");
      return;
    }
    setCreatingTemplate(true);
    try {
      const bodyExamples = tplForm.bodyExamplesCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/v2/whatsapp/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          name: tplForm.name,
          category: tplForm.category,
          language: tplForm.language,
          headerText: tplForm.headerText || undefined,
          bodyText: tplForm.bodyText,
          footerText: tplForm.footerText || undefined,
          bodyExamples: bodyExamples.length > 0 ? bodyExamples : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Template creation failed");
      flash(
        "success",
        `Template "${tplForm.name}" submitted to Meta (status: ${data.template?.status || "PENDING"}).`
      );
      setTplForm({
        name: "",
        category: "UTILITY",
        language: "en_US",
        headerText: "",
        bodyText: "",
        footerText: "",
        bodyExamplesCsv: "",
      });
      await syncTemplates(selectedAccountId);
    } catch (err) {
      flash(
        "error",
        err instanceof Error ? err.message : "Template creation failed"
      );
    } finally {
      setCreatingTemplate(false);
    }
  }

  function applyPresetToTemplateForm(p: StarterTemplatePreset) {
    setTplForm({
      name: p.name,
      category: p.category,
      language: p.language,
      headerText: p.headerText,
      bodyText: p.bodyText,
      footerText: p.footerText,
      bodyExamplesCsv: p.bodyExamples.join(", "),
    });
    flash("success", `Loaded preset "${p.name}" into Create Template form.`);
  }

  async function handleSendTest(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAccountId) {
      flash("error", "Select a connected WhatsApp number first.");
      return;
    }
    setSendingMsg(true);
    try {
      const bodyParams = sendForm.bodyParamsCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/v2/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          to: sendForm.to,
          type: sendForm.type,
          text: sendForm.type === "text" ? sendForm.text : undefined,
          templateName:
            sendForm.type === "template" ? sendForm.templateName : undefined,
          languageCode: sendForm.languageCode,
          bodyParams:
            sendForm.type === "template" && bodyParams.length > 0
              ? bodyParams
              : undefined,
          mediaUrl:
            sendForm.type === "image" || sendForm.type === "document"
              ? sendForm.mediaUrl
              : undefined,
          caption: sendForm.caption || undefined,
          filename: sendForm.type === "document" ? sendForm.filename : undefined,
          category: sendForm.category,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Send failed");
      flash("success", `Message sent to ${data.phone} (ID: ${data.metaMsgId || data.id}).`);
      await loadMessages(selectedAccountId, phoneFilter);
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Failed to send");
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleSaveForwarder(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAccountId) return;
    setSavingForward(true);
    try {
      const payload: Record<string, unknown> = {
        forwardWebhookUrl: forwardForm.forwardWebhookUrl,
        autoreplyEnabled: forwardForm.autoreplyEnabled,
      };
      if (forwardForm.forwardWebhookSecret.trim() !== "") {
        payload.forwardWebhookSecret = forwardForm.forwardWebhookSecret.trim();
      }
      const res = await fetch(
        `/v2/whatsapp/accounts/${encodeURIComponent(selectedAccountId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update settings");
      flash("success", "Auto-reply & CRM forwarder settings saved.");
      await loadAccounts();
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingForward(false);
    }
  }

  async function handleTestForward() {
    if (!selectedAccountId) return;
    setTestingForward(true);
    try {
      const res = await fetch(
        `/v2/whatsapp/accounts/${encodeURIComponent(selectedAccountId)}`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Forward test failed");
      flash("success", data.message || "Test webhook event forwarded!");
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Forward test failed");
    } finally {
      setTestingForward(false);
    }
  }

  async function handleAddRule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAccountId) return;
    setSavingRule(true);
    try {
      const res = await fetch("/v2/whatsapp/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          keyword: ruleForm.keyword,
          replyText: ruleForm.replyText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create rule");
      setRuleForm({ keyword: "", replyText: "" });
      flash("success", "Keyword auto-reply rule added.");
      await loadRules(selectedAccountId);
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Rule creation failed");
    } finally {
      setSavingRule(false);
    }
  }

  async function handleDeleteRule(ruleId: string) {
    const res = await fetch(
      `/v2/whatsapp/rules?id=${encodeURIComponent(ruleId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      flash("success", "Rule deleted.");
      await loadRules(selectedAccountId);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-emerald-400" />
            FlowCrisp WhatsApp
            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              Cloud API v22.0 + Coexistence
            </span>
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Official Meta WhatsApp Business Cloud API with Coexistence, Templates,
            Auto-Replies, CRM Webhook Forwarding &amp; 11 MCP Tools.
          </p>
        </div>

        {accounts.length > 0 && (
          <select
            value={selectedAccountId}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedAccountId(nextId);
              applyAccountForwardDefaults(accounts.find((a) => a.id === nextId));
            }}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.displayName || "WhatsApp"} ({acc.phoneNumber || acc.phoneNumberId})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Notice Banner */}
      {notice && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            notice.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/30 bg-rose-500/10 text-rose-200"
          }`}
        >
          <span className="flex items-center gap-2">
            {notice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            {notice.text}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="opacity-70 hover:opacity-100 text-[11px]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        {(
          [
            { id: "connect", label: "Connect & Webhook", icon: <Link2 className="h-3.5 w-3.5" /> },
            { id: "chat", label: "Team Chat (2-Way)", icon: <MessageCircle className="h-3.5 w-3.5" /> },
            { id: "broadcasts", label: "Broadcasts & CRM", icon: <Megaphone className="h-3.5 w-3.5" /> },
            { id: "aibot", label: "AI Smart Chatbot", icon: <Bot className="h-3.5 w-3.5" /> },
            { id: "templates", label: "Templates", icon: <FileText className="h-3.5 w-3.5" /> },
            { id: "inbox", label: "Test Sender & Logs", icon: <Inbox className="h-3.5 w-3.5" /> },
            { id: "automation", label: "Auto-Reply & CRM Forwarder", icon: <Webhook className="h-3.5 w-3.5" /> },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
              subTab === t.id
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                : "bg-zinc-900/70 text-zinc-400 border border-zinc-800 hover:text-white"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* =====================================================================
          SUB-TAB 1: CONNECT & WEBHOOK
      ===================================================================== */}
      {subTab === "connect" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            {/* Meta Embedded Signup Card */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    1-Click Meta Embedded Signup (Coexistence)
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Keep using your WhatsApp Business mobile app alongside FlowCrisp
                    Cloud API v22.0 simultaneously.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  OFFICIAL
                </span>
              </div>
              <button
                type="button"
                onClick={handleEmbeddedSignup}
                disabled={launchingEmbedded}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
              >
                {launchingEmbedded ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MessageCircle className="h-4 w-4" />
                )}
                Connect with Meta WhatsApp Embedded Signup
              </button>
              {(!metaAppId || !whatsappConfigId) && (
                <p className="text-[11px] text-amber-300/90">
                  Admin note: Set <code className="text-amber-200">META_APP_ID</code> &amp;{" "}
                  <code className="text-amber-200">WHATSAPP_CONFIG_ID</code> in Admin
                  Panel → Settings to activate 1-click Embedded Signup, or use Manual
                  Connect below right away.
                </p>
              )}
            </div>

            {/* Manual Connect Form */}
            <form
              onSubmit={handleManualConnect}
              className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3"
            >
              <h2 className="text-sm font-semibold text-white">
                Manual Connect (Immediate Testing / System User Token)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Display Name (optional, auto-fetched)"
                  value={manualForm.displayName}
                  onChange={(e) =>
                    setManualForm({ ...manualForm, displayName: e.target.value })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                />
                <input
                  type="text"
                  placeholder="Phone Number (e.g. +91 98765 43210)"
                  value={manualForm.phoneNumber}
                  onChange={(e) =>
                    setManualForm({ ...manualForm, phoneNumber: e.target.value })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                />
                <input
                  type="text"
                  required
                  placeholder="Phone Number ID *"
                  value={manualForm.phoneNumberId}
                  onChange={(e) =>
                    setManualForm({ ...manualForm, phoneNumberId: e.target.value })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                />
                <input
                  type="text"
                  placeholder="WABA ID (needed for Templates)"
                  value={manualForm.wabaId}
                  onChange={(e) =>
                    setManualForm({ ...manualForm, wabaId: e.target.value })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                />
              </div>
              <input
                type="password"
                required
                placeholder="Meta Cloud API Permanent / System User Access Token *"
                value={manualForm.accessToken}
                onChange={(e) =>
                  setManualForm({ ...manualForm, accessToken: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
              />
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={manualForm.coexistence}
                  onChange={(e) =>
                    setManualForm({ ...manualForm, coexistence: e.target.checked })
                  }
                  className="rounded border-zinc-700 bg-zinc-900"
                />
                Coexistence enabled (WhatsApp Business Mobile App + Cloud API)
              </label>
              <button
                type="submit"
                disabled={savingAccount}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition"
              >
                {savingAccount ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Connect WhatsApp Number
              </button>
            </form>
          </div>

          {/* Right: Live Webhook Config + Connected Numbers */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Webhook className="h-4 w-4 text-indigo-400" />
                Meta Cloud API Webhook Setup
              </h2>
              <div className="space-y-1.5">
                <label className="text-[11px] text-zinc-400">
                  Callback URL (Paste in Meta App Dashboard → WhatsApp → Configuration)
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-[11px] text-emerald-300">
                    {webhookUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText("webhook", webhookUrl)}
                    className="rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-zinc-300 hover:text-white"
                    title="Copy Webhook URL"
                  >
                    {copiedKey === "webhook" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {isAdmin && (
                <div className="space-y-1.5">
                  <label className="text-[11px] text-zinc-400">
                    Verify Token (from Admin Panel → Settings)
                  </label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 truncate rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-[11px] text-indigo-300">
                      {whatsappWebhookVerifyToken ||
                        "(Not set yet — configure in Admin Panel)"}
                    </code>
                    {whatsappWebhookVerifyToken && (
                      <button
                        type="button"
                        onClick={() =>
                          copyText("verify", whatsappWebhookVerifyToken)
                        }
                        className="rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-zinc-300 hover:text-white"
                        title="Copy Verify Token"
                      >
                        {copiedKey === "verify" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}
              <p className="text-[11px] text-zinc-500">
                Subscribe to webhook field <code className="text-zinc-300">messages</code>.
                Inbound messages &amp; delivery statuses route automatically by{" "}
                <code className="text-zinc-300">phone_number_id</code>.
              </p>
            </div>

            {/* Connected Numbers */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">
                  Connected Numbers ({accounts.length})
                </h2>
                <button
                  type="button"
                  onClick={loadAccounts}
                  className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${loadingAccounts ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
              </div>
              {accounts.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  No WhatsApp numbers connected yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {accounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-white truncate">
                            {acc.displayName || "WhatsApp Account"}
                          </span>
                          {acc.coexistence && (
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300">
                              COEXISTENCE
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400">
                          {acc.phoneNumber || "—"} • ID: {acc.phoneNumberId}
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          WABA: {acc.wabaId || "—"} • Token: {acc.tokenPreview}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAccount(acc.id)}
                        className="p-1.5 text-zinc-500 hover:text-rose-400"
                        title="Disconnect number"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 2: TEMPLATES
      ===================================================================== */}
      {subTab === "templates" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handleCreateTemplate}
              className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white">
                  Quick-Create Meta Template
                </h2>
                <button
                  type="button"
                  onClick={() => setShowStarterPack((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/20 transition"
                >
                  <Sparkles className="h-3 w-3" />
                  Load B2B Wholesale Starter Pack
                </button>
              </div>

              {showStarterPack && (
                <div className="rounded-lg border border-indigo-500/30 bg-zinc-950 p-3 space-y-2">
                  <p className="text-[11px] text-zinc-400">
                    Click any preset to pre-fill the template form below:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {B2B_STARTER_PACK.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => applyPresetToTemplateForm(p)}
                        className="text-left rounded-lg border border-zinc-800 bg-zinc-900/80 p-2.5 hover:border-indigo-500/50 transition"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-white truncate">
                            {p.name}
                          </span>
                          <span className="text-[9px] uppercase text-indigo-300">
                            {p.category}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-400 line-clamp-2 mt-1">
                          {p.bodyText}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="template_name_snake_case"
                  value={tplForm.name}
                  onChange={(e) =>
                    setTplForm({ ...tplForm, name: e.target.value })
                  }
                  className="sm:col-span-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                />
                <select
                  value={tplForm.category}
                  onChange={(e) =>
                    setTplForm({
                      ...tplForm,
                      category: e.target.value as
                        | "UTILITY"
                        | "MARKETING"
                        | "AUTHENTICATION",
                    })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                >
                  <option value="UTILITY">UTILITY</option>
                  <option value="MARKETING">MARKETING</option>
                  <option value="AUTHENTICATION">AUTHENTICATION</option>
                </select>
                <input
                  type="text"
                  placeholder="en_US"
                  value={tplForm.language}
                  onChange={(e) =>
                    setTplForm({ ...tplForm, language: e.target.value })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                placeholder="Optional Header Text"
                value={tplForm.headerText}
                onChange={(e) =>
                  setTplForm({ ...tplForm, headerText: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={4}
                required
                placeholder="Body text (use {{1}}, {{2}} for dynamic variables)..."
                value={tplForm.bodyText}
                onChange={(e) =>
                  setTplForm({ ...tplForm, bodyText: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Optional Footer (e.g. Reply STOP to opt out)"
                  value={tplForm.footerText}
                  onChange={(e) =>
                    setTplForm({ ...tplForm, footerText: e.target.value })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Sample values CSV (for {{1}}, {{2}})"
                  value={tplForm.bodyExamplesCsv}
                  onChange={(e) =>
                    setTplForm({ ...tplForm, bodyExamplesCsv: e.target.value })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                disabled={creatingTemplate || !selectedAccountId}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
              >
                {creatingTemplate ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Submit Template to Meta
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Meta Message Templates ({templates.length})
              </h2>
              <button
                type="button"
                onClick={() => syncTemplates(selectedAccountId)}
                disabled={loadingTemplates || !selectedAccountId}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingTemplates ? "animate-spin" : ""}`}
                />
                Sync from Meta
              </button>
            </div>

            {templates.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
                Click &quot;Sync from Meta&quot; to fetch templates from your WABA.
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {templates.map((t) => (
                  <div
                    key={`${t.id}-${t.name}`}
                    className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        {t.name}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-zinc-400">
                          {t.language} • {t.category}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            t.status === "APPROVED"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : t.status === "REJECTED"
                              ? "bg-rose-500/15 text-rose-300"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: TEST SENDER & LIVE INBOX
      ===================================================================== */}
      {subTab === "inbox" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleSendTest}
            className="lg:col-span-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3 self-start"
          >
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Send className="h-4 w-4 text-emerald-400" />
              Test Message Sender
            </h2>
            <input
              type="text"
              required
              placeholder="Recipient Phone (E.164 digits, e.g. 919876543210)"
              value={sendForm.to}
              onChange={(e) => setSendForm({ ...sendForm, to: e.target.value })}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={sendForm.type}
                onChange={(e) =>
                  setSendForm({
                    ...sendForm,
                    type: e.target.value as
                      | "text"
                      | "template"
                      | "image"
                      | "document",
                  })
                }
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              >
                <option value="text">Free Text (24h window)</option>
                <option value="template">Approved Template</option>
                <option value="image">Image URL</option>
                <option value="document">Document / PDF URL</option>
              </select>
              <select
                value={sendForm.category}
                onChange={(e) =>
                  setSendForm({
                    ...sendForm,
                    category: e.target.value as "UTILITY" | "MARKETING",
                  })
                }
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              >
                <option value="UTILITY">UTILITY</option>
                <option value="MARKETING">MARKETING</option>
              </select>
            </div>

            {sendForm.type === "text" && (
              <textarea
                rows={4}
                required
                placeholder="Type message body..."
                value={sendForm.text}
                onChange={(e) =>
                  setSendForm({ ...sendForm, text: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            )}

            {sendForm.type === "template" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <select
                    value={
                      templates.some(
                        (t) =>
                          t.name === sendForm.templateName &&
                          t.language === sendForm.languageCode
                      )
                        ? `${sendForm.templateName}::${sendForm.languageCode}`
                        : "__custom__"
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "__custom__") {
                        setSendForm({ ...sendForm, templateName: "" });
                        return;
                      }
                      const [tName, tLang] = val.split("::");
                      const found = templates.find(
                        (t) => t.name === tName && t.language === tLang
                      );
                      setSendForm({
                        ...sendForm,
                        templateName: tName || "",
                        languageCode: tLang || "en_US",
                        category:
                          found?.category?.toUpperCase() === "MARKETING"
                            ? "MARKETING"
                            : "UTILITY",
                      });
                    }}
                    className="flex-1 min-w-0 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  >
                    <option value="__custom__">
                      {templates.length > 0
                        ? "Custom template name..."
                        : "Sync templates or enter custom name..."}
                    </option>
                    {templates.map((t) => (
                      <option
                        key={`${t.id}-${t.name}-${t.language}`}
                        value={`${t.name}::${t.language}`}
                      >
                        {t.name} ({t.language}) — {t.status}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => syncTemplates()}
                    disabled={loadingTemplates || !selectedAccountId}
                    title="Sync Meta Templates"
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-2 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        loadingTemplates ? "animate-spin" : ""
                      }`}
                    />
                    Sync
                  </button>
                </div>

                {!templates.some(
                  (t) =>
                    t.name === sendForm.templateName &&
                    t.language === sendForm.languageCode
                ) && (
                  <input
                    type="text"
                    required
                    placeholder="Template Name (lowercase, e.g. hello_world)"
                    value={sendForm.templateName}
                    onChange={(e) =>
                      setSendForm({ ...sendForm, templateName: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                )}

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Language (en_US)"
                    value={sendForm.languageCode}
                    onChange={(e) =>
                      setSendForm({ ...sendForm, languageCode: e.target.value })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Body params CSV (opt.)"
                    value={sendForm.bodyParamsCsv}
                    onChange={(e) =>
                      setSendForm({
                        ...sendForm,
                        bodyParamsCsv: e.target.value,
                      })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            )}

            {(sendForm.type === "image" || sendForm.type === "document") && (
              <div className="space-y-2">
                <input
                  type="url"
                  required
                  placeholder="Public HTTPS Media URL *"
                  value={sendForm.mediaUrl}
                  onChange={(e) =>
                    setSendForm({ ...sendForm, mediaUrl: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                />
                {sendForm.type === "document" && (
                  <input
                    type="text"
                    placeholder="Filename (e.g. catalogue.pdf)"
                    value={sendForm.filename}
                    onChange={(e) =>
                      setSendForm({ ...sendForm, filename: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                )}
                <input
                  type="text"
                  placeholder="Caption (optional)"
                  value={sendForm.caption}
                  onChange={(e) =>
                    setSendForm({ ...sendForm, caption: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={sendingMsg || !selectedAccountId}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
            >
              {sendingMsg ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Send via Cloud API v22.0
            </button>
          </form>

          {/* Live Inbox / Logs */}
          <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">
                Live Inbox &amp; Delivery Logs ({messages.length})
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Filter phone..."
                  value={phoneFilter}
                  onChange={(e) => setPhoneFilter(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white w-36"
                />
                <button
                  type="button"
                  onClick={() => loadMessages(selectedAccountId, phoneFilter)}
                  className="rounded-lg border border-zinc-700 bg-zinc-950 p-1.5 text-zinc-300 hover:text-white"
                  title="Refresh messages"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingMessages ? "animate-spin" : ""}`}
                  />
                </button>
              </div>
            </div>

            {messages.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-800 p-10 text-center text-xs text-zinc-500">
                No WhatsApp messages logged yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          m.direction === "inbound"
                            ? "bg-sky-500/15 text-sky-300"
                            : "bg-indigo-500/15 text-indigo-300"
                        }`}
                      >
                        {m.direction}
                      </span>
                      <span className="font-semibold text-white">
                        {m.contactName ? `${m.contactName} (${m.phone})` : m.phone}
                      </span>
                      {m.contactOptOut && (
                        <span className="rounded bg-rose-500/20 border border-rose-500/30 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                          OPT-OUT
                        </span>
                      )}
                      <span
                        className={`ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          m.status === "read"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : m.status === "delivered"
                            ? "bg-teal-500/15 text-teal-300"
                            : m.status === "failed"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-200 whitespace-pre-wrap break-words">
                      {m.body}
                    </p>
                    {m.error && (
                      <p className="text-[11px] text-rose-400">Error: {m.error}</p>
                    )}
                    <p className="text-[10px] text-zinc-500">
                      {new Date(m.createdAt).toLocaleString()} • {m.type}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 4: AUTO-REPLY RULES & CRM WEBHOOK FORWARDER
      ===================================================================== */}
      {subTab === "automation" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* CRM Webhook Forwarder */}
          <form
            onSubmit={handleSaveForwarder}
            className="lg:col-span-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3 self-start"
          >
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-indigo-400" />
              CRM Webhook Forwarder (Google Sheets / n8n)
            </h2>
            <p className="text-xs text-zinc-400">
              Forwards normalized inbound &amp; delivery status events via HTTP POST
              (follows HTTP 302 redirects non-blockingly for Google Apps Script).
            </p>
            <label className="flex items-center gap-2 text-xs text-zinc-200">
              <input
                type="checkbox"
                checked={forwardForm.autoreplyEnabled}
                onChange={(e) =>
                  setForwardForm({
                    ...forwardForm,
                    autoreplyEnabled: e.target.checked,
                  })
                }
              />
              Enable keyword auto-replies &amp; STOP opt-out confirmation
            </label>
            <input
              type="url"
              placeholder="https://script.google.com/macros/s/.../exec"
              value={forwardForm.forwardWebhookUrl}
              onChange={(e) =>
                setForwardForm({
                  ...forwardForm,
                  forwardWebhookUrl: e.target.value,
                })
              }
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="password"
              placeholder={
                selectedAccount?.hasForwardSecret
                  ? "Forward secret saved (leave blank to keep)"
                  : "Optional Forward Webhook Secret"
              }
              value={forwardForm.forwardWebhookSecret}
              onChange={(e) =>
                setForwardForm({
                  ...forwardForm,
                  forwardWebhookSecret: e.target.value,
                })
              }
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={savingForward || !selectedAccountId}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {savingForward && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Forwarder
              </button>
              <button
                type="button"
                onClick={handleTestForward}
                disabled={
                  testingForward ||
                  !selectedAccountId ||
                  !selectedAccount?.forwardWebhookUrl
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
              >
                {testingForward && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Test Forward
              </button>
            </div>
          </form>

          {/* Keyword Auto-Reply Rules */}
          <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
            <h2 className="text-sm font-semibold text-white">
              Keyword Auto-Reply Rules ({rules.length})
            </h2>
            <form onSubmit={handleAddRule} className="space-y-2.5">
              <input
                type="text"
                required
                placeholder="Trigger keywords (comma-separated, e.g. catalogue,catalog,pdf,price list)"
                value={ruleForm.keyword}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, keyword: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={3}
                required
                placeholder="Auto-reply message sent inside the free 24h window..."
                value={ruleForm.replyText}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, replyText: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                disabled={savingRule || !selectedAccountId}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {savingRule ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Add Auto-Reply Rule
              </button>
            </form>

            {rules.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No keyword rules configured for this number yet.
              </p>
            ) : (
              <div className="space-y-2">
                {rules.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap gap-1">
                        {r.keyword.split(",").map((k) => (
                          <span
                            key={k}
                            className="rounded bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300"
                          >
                            {k.trim()}
                          </span>
                        ))}
                      </div>
                      <p className="text-xs text-zinc-300 whitespace-pre-wrap">
                        {r.replyText}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteRule(r.id)}
                      className="p-1.5 text-zinc-500 hover:text-rose-400 shrink-0"
                      title="Delete rule"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 5: 2-WAY TEAM CHAT INBOX (PHASE 2)
      ===================================================================== */}
      {subTab === "chat" && (
        <WhatsAppTeamChatView
          accountId={selectedAccountId}
          onNotice={setNotice}
        />
      )}

      {/* =====================================================================
          SUB-TAB 6: BULK BROADCAST CAMPAIGNS & CSV CRM (PHASE 2)
      ===================================================================== */}
      {subTab === "broadcasts" && (
        <WhatsAppBroadcastsView
          accountId={selectedAccountId}
          templates={templates}
          onNotice={setNotice}
        />
      )}

      {/* =====================================================================
          SUB-TAB 7: AI SMART CHATBOT (24H FREE WINDOW + HUMAN HANDOFF)
      ===================================================================== */}
      {subTab === "aibot" && (
        <WhatsAppAiBotView
          accountId={selectedAccountId}
          onNotice={setNotice}
        />
      )}
    </div>
  );
}
