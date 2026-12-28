"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bot,
  Check,
  CheckCheck,
  Image as ImageIcon,
  Layers,
  List,
  Loader2,
  Megaphone,
  MessageCircle,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Tag,
  Trash2,
  Upload,
  Users,
} from "lucide-react";

interface WaContact {
  id: string;
  waAccountId: string;
  phone: string;
  name: string;
  optOut: boolean;
  aiPaused?: boolean;
  tags: string[];
  notes?: string;
  attributes?: Record<string, string>;
  lastInboundAt: string | null;
  within24hWindow: boolean;
  lastMessageBody: string | null;
  lastMessageAt: string | null;
  messageCount: number;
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

interface WaTemplate {
  id: string;
  name: string;
  language: string;
  status: string;
  category: string;
}

interface WaCampaign {
  id: string;
  waAccountId: string;
  name: string;
  templateName: string;
  templateLanguage: string;
  bodyParams: string[];
  status: string;
  scheduledAt: string | null;
  totalRecipients: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  repliedCount?: number;
  failedCount: number;
  skippedOptOutCount: number;
  pendingCount: number;
  createdAt: string;
}

const QUICK_REPLIES = [
  "Thanks for reaching out! How can we help today?",
  "Here is our latest product catalog & price list.",
  "Your order has been dispatched! Tracking details coming shortly.",
];

export function WhatsAppTeamChatView({
  accountId,
  onNotice,
}: {
  accountId: string;
  onNotice: (n: { type: "success" | "error"; text: string }) => void;
}) {
  const [contacts, setContacts] = useState<WaContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [activePhone, setActivePhone] = useState<string>("");

  const [messages, setMessages] = useState<WaMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);

  const [replyMode, setReplyMode] = useState<"text" | "buttons" | "list" | "media">("text");
  const [textInput, setTextInput] = useState("");
  const [btn1, setBtn1] = useState("Yes, Interested");
  const [btn2, setBtn2] = useState("Send Catalog");
  const [btn3, setBtn3] = useState("");
  const [listButtonText, setListButtonText] = useState("View Options");
  const [listRows, setListRows] = useState<Array<{ title: string; description: string }>>([
    { title: "Product Catalogue", description: "Receive our latest PDF catalogue & pricing" },
    { title: "Request Dealer Quote", description: "Bulk MOQ & wholesale margins" },
    { title: "Talk to Human Agent", description: "Connect with our sales desk" },
  ]);
  const [mediaType, setMediaType] = useState<"image" | "document" | "video">("image");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaFilename, setMediaFilename] = useState("");
  const [mediaCaption, setMediaCaption] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [sending, setSending] = useState(false);

  const [editingName, setEditingName] = useState("");
  const [editingTags, setEditingTags] = useState("");
  const [editingNotes, setEditingNotes] = useState("");
  const [inboxFilter, setInboxFilter] = useState<
    "all" | "24h" | "ai" | "human" | "optout"
  >("all");
  const [savingContact, setSavingContact] = useState(false);

  const loadContacts = useCallback(async () => {
    if (!accountId) return;
    setLoadingContacts(true);
    try {
      const qs = new URLSearchParams({ accountId });
      if (search.trim()) qs.set("search", search.trim());
      if (tagFilter.trim()) qs.set("tag", tagFilter.trim());
      const res = await fetch(`/v2/whatsapp/contacts?${qs.toString()}`);
      const data = await res.json();
      const items = Array.isArray(data.items) ? (data.items as WaContact[]) : [];
      setContacts(items);
      if (!activePhone && items.length > 0) {
        setActivePhone(items[0].phone);
      }
    } catch {
      // ignore
    } finally {
      setLoadingContacts(false);
    }
  }, [accountId, search, tagFilter, activePhone]);

  const loadThread = useCallback(async () => {
    if (!accountId || !activePhone) {
      setMessages([]);
      return;
    }
    setLoadingThread(true);
    try {
      const qs = new URLSearchParams({ accountId, phone: activePhone, limit: "100" });
      const res = await fetch(`/v2/whatsapp/messages?${qs.toString()}`);
      const data = await res.json();
      const items = Array.isArray(data.items) ? (data.items as WaMessage[]) : [];
      setMessages([...items].reverse());
    } catch {
      // ignore
    } finally {
      setLoadingThread(false);
    }
  }, [accountId, activePhone]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    loadThread();
  }, [loadThread]);

  const activeContact = useMemo(
    () => contacts.find((c) => c.phone === activePhone) || null,
    [contacts, activePhone]
  );

  const filteredContacts = useMemo(() => {
    return contacts.filter((c) => {
      if (inboxFilter === "24h") return c.within24hWindow && !c.optOut;
      if (inboxFilter === "ai") return !c.aiPaused && !c.optOut;
      if (inboxFilter === "human") return Boolean(c.aiPaused);
      if (inboxFilter === "optout") return c.optOut;
      return true;
    });
  }, [contacts, inboxFilter]);

  useEffect(() => {
    setEditingName(activeContact ? activeContact.name : "");
    setEditingTags(activeContact ? activeContact.tags.join(", ") : "");
    setEditingNotes(activeContact ? activeContact.notes || "" : "");
  }, [activeContact]);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    contacts.forEach((c) => c.tags.forEach((t) => s.add(t)));
    return Array.from(s).slice(0, 10);
  }, [contacts]);

  const handleSaveTags = async () => {
    if (!activeContact) return;
    setSavingContact(true);
    try {
      const res = await fetch("/v2/whatsapp/contacts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeContact.id,
          name: editingName,
          tags: editingTags,
          notes: editingNotes,
        }),
      });
      if (!res.ok) throw new Error("Could not update contact CRM profile.");
      onNotice({ type: "success", text: "CRM profile (name, tags & notes) saved." });
      await loadContacts();
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save CRM profile",
      });
    } finally {
      setSavingContact(false);
    }
  };

  const handleToggleOptOut = async () => {
    if (!activeContact) return;
    setSavingContact(true);
    try {
      const res = await fetch("/v2/whatsapp/contacts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: activeContact.id, optOut: !activeContact.optOut }),
      });
      if (!res.ok) throw new Error("Failed to toggle opt-out.");
      onNotice({
        type: "success",
        text: activeContact.optOut
          ? "Contact re-opted in."
          : "Contact marked as OPT-OUT.",
      });
      await loadContacts();
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update opt-out",
      });
    } finally {
      setSavingContact(false);
    }
  };

  const handleToggleAiPaused = async () => {
    if (!accountId || !activeContact) return;
    setSavingContact(true);
    try {
      const nextPaused = !activeContact.aiPaused;
      const res = await fetch("/v2/whatsapp/ai-bot", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          phone: activeContact.phone,
          aiPaused: nextPaused,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update AI handoff state");
      onNotice({
        type: "success",
        text: nextPaused
          ? "AI Smart Chatbot paused for this contact (Human Handoff active)."
          : "AI Smart Chatbot resumed for this contact.",
      });
      await loadContacts();
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to toggle AI state",
      });
    } finally {
      setSavingContact(false);
    }
  };

  const handleMediaFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !accountId) return;
    setUploadingMedia(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("accountId", accountId);
      const res = await fetch("/v2/whatsapp/media", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Media upload failed");
      setMediaUrl(data.publicUrl || "");
      setMediaFilename(data.filename || file.name);
      if (data.mediaType === "image" || data.mediaType === "document" || data.mediaType === "video") {
        setMediaType(data.mediaType);
      }
      onNotice({
        type: "success",
        text: `Uploaded ${data.filename} (${Math.round((data.sizeBytes || 0) / 1024)} KB) — ready to send!`,
      });
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to upload media",
      });
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId || !activePhone) return;
    setSending(true);
    try {
      if (replyMode === "text") {
        const res = await fetch("/v2/whatsapp/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accountId,
            to: activePhone,
            type: "text",
            text: textInput,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to send text");
        setTextInput("");
      } else if (replyMode === "buttons") {
        const buttons = [btn1, btn2, btn3]
          .map((t, i) => ({ id: `btn_${i + 1}`, title: t.trim() }))
          .filter((b) => b.title);
        const res = await fetch("/v2/whatsapp/interactive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accountId,
            to: activePhone,
            mode: "buttons",
            bodyText: textInput,
            buttons,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to send interactive buttons");
        setTextInput("");
      } else if (replyMode === "list") {
        const cleanedRows = listRows
          .map((r, i) => ({
            id: `row_${i + 1}`,
            title: r.title.trim().slice(0, 24),
            description: r.description.trim().slice(0, 72) || undefined,
          }))
          .filter((r) => r.title);
        if (cleanedRows.length === 0) {
          throw new Error("Add at least 1 row to send an Interactive List Menu.");
        }
        const res = await fetch("/v2/whatsapp/interactive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accountId,
            to: activePhone,
            mode: "list",
            bodyText: textInput,
            listButtonText: listButtonText.trim().slice(0, 20) || "View Options",
            listRows: cleanedRows,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to send interactive list menu");
        setTextInput("");
      } else {
        const res = await fetch("/v2/whatsapp/interactive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accountId,
            to: activePhone,
            mode: mediaType,
            mediaUrl,
            caption: mediaCaption,
            filename: mediaFilename || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to send media");
        setMediaUrl("");
        setMediaFilename("");
        setMediaCaption("");
      }
      onNotice({ type: "success", text: "Message sent via Cloud API v27.0!" });
      await loadThread();
      await loadContacts();
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Message send failed",
      });
    } finally {
      setSending(false);
    }
  };

  if (!accountId) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-xs text-zinc-400">
        Connect a WhatsApp account first to open the 2-Way Team Chat Inbox.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[580px]">
      {/* Left Sidebar: Filtered Contacts (3 cols) */}
      <div className="lg:col-span-3 rounded-xl border border-zinc-800 bg-zinc-950/80 flex flex-col overflow-hidden">
        <div className="p-3 border-b border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-emerald-400" />
              Inbox ({filteredContacts.length})
            </span>
            <button
              type="button"
              onClick={loadContacts}
              className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingContacts ? "animate-spin" : ""}`} />
            </button>
          </div>
          {/* Smart Inbox Filter Pills */}
          <div className="flex flex-wrap gap-1">
            {(
              [
                ["all", "All"],
                ["24h", "24h Open"],
                ["ai", "AI"],
                ["human", "Human"],
                ["optout", "Opt-Out"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setInboxFilter(id)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                  inboxFilter === id
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, tag..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setTagFilter("")}
                className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                  !tagFilter ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-900 text-zinc-400"
                }`}
              >
                All Tags
              </button>
              {allTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTagFilter(t === tagFilter ? "" : t)}
                  className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                    tagFilter === t
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-zinc-900 text-zinc-400 hover:text-white"
                  }`}
                >
                  #{t}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/60 max-h-[540px]">
          {filteredContacts.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              No contacts match this filter.
            </div>
          ) : (
            filteredContacts.map((c) => {
              const selected = c.phone === activePhone;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActivePhone(c.phone)}
                  className={`w-full text-left p-3 transition ${
                    selected ? "bg-emerald-500/10 border-l-2 border-emerald-400" : "hover:bg-zinc-900/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">
                      {c.name || `+${c.phone}`}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {c.aiPaused && (
                        <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[8.5px] font-bold text-amber-300">
                          HUMAN
                        </span>
                      )}
                      {c.optOut && (
                        <span className="rounded bg-rose-500/20 px-1 py-0.5 text-[8.5px] font-bold text-rose-300">
                          OPT-OUT
                        </span>
                      )}
                      {c.within24hWindow && !c.optOut && (
                        <span
                          title="24h Free Service Window Open"
                          className="h-2 w-2 rounded-full bg-emerald-400"
                        />
                      )}
                    </div>
                  </div>
                  <div className="text-[10px] text-zinc-500 font-mono">+{c.phone}</div>
                  {c.lastMessageBody && (
                    <p className="mt-1 truncate text-[11px] text-zinc-400">{c.lastMessageBody}</p>
                  )}
                  {c.tags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {c.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] text-zinc-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Center Pane: 2-Way Thread + Composer (6 cols) */}
      <div className="lg:col-span-6 rounded-xl border border-zinc-800 bg-zinc-950/80 flex flex-col overflow-hidden">
        {!activeContact ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-500">
            <MessageCircle className="h-8 w-8 text-zinc-700 mb-2" />
            <p className="text-xs">Select a contact on the left to open the 2-way WhatsApp thread.</p>
          </div>
        ) : (
          <>
            {/* Thread Header + Tag Editor */}
            <div className="border-b border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    {activeContact.name || `+${activeContact.phone}`}
                    {activeContact.within24hWindow ? (
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        24h Window Open (Free Replies)
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        Outside 24h (Use Template)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400">+{activeContact.phone}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingContact}
                    onClick={handleToggleAiPaused}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      activeContact.aiPaused
                        ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                        : "border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
                    }`}
                  >
                    <Bot className="h-3 w-3" />
                    {activeContact.aiPaused ? "AI Paused (Resume)" : "AI Active (Handoff)"}
                  </button>
                  <button
                    type="button"
                    disabled={savingContact}
                    onClick={handleToggleOptOut}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      activeContact.optOut
                        ? "border-rose-500/40 bg-rose-500/15 text-rose-200"
                        : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-white"
                    }`}
                  >
                    <ShieldAlert className="h-3 w-3" />
                    {activeContact.optOut ? "OPTED OUT (Re-enable)" : "Mark Opt-Out"}
                  </button>
                  <button
                    type="button"
                    onClick={loadThread}
                    className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingThread ? "animate-spin" : ""}`} />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Tag className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                <input
                  type="text"
                  value={editingTags}
                  onChange={(e) => setEditingTags(e.target.value)}
                  placeholder="Tags (comma-separated: VIP, Wholesale, Lead)"
                  className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={savingContact}
                  onClick={handleSaveTags}
                  className="rounded-lg bg-zinc-800 px-3 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700"
                >
                  Save Tags
                </button>
              </div>
            </div>

            {/* Messages Timeline */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[340px] bg-zinc-950/50">
              {messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No messages with this contact yet. Send a message below!
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.direction === "outbound" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                        m.direction === "outbound"
                          ? "rounded-tr-none bg-emerald-600/20 border border-emerald-500/30 text-emerald-50"
                          : "rounded-tl-none bg-zinc-800/90 text-zinc-100"
                      }`}
                    >
                      {m.templateName && (
                        <div className="mb-1 text-[10px] font-mono text-emerald-300">
                          Template: {m.templateName}
                        </div>
                      )}
                      <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                      <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-zinc-400">
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        {m.direction === "outbound" && (
                          <span
                            className={
                              m.status === "read"
                                ? "text-sky-400"
                                : m.status === "failed"
                                ? "text-rose-400"
                                : "text-zinc-400"
                            }
                          >
                            {m.status === "read" || m.status === "delivered" ? (
                              <CheckCheck className="h-3 w-3 inline" />
                            ) : m.status === "failed" ? (
                              "Failed"
                            ) : (
                              <Check className="h-3 w-3 inline" />
                            )}
                          </span>
                        )}
                      </div>
                      {m.error && (
                        <p className="mt-1 text-[10px] text-rose-300">{m.error}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Composer: Text | Interactive Buttons | Media */}
            <form onSubmit={handleSend} className="border-t border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "text", label: "Text", icon: MessageCircle },
                      { id: "buttons", label: "Buttons (3)", icon: Layers },
                      { id: "list", label: "List Menu (10)", icon: List },
                      { id: "media", label: "Image / PDF Media", icon: ImageIcon },
                    ] as const
                  ).map((mode) => {
                    const Icon = mode.icon;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setReplyMode(mode.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          replyMode === mode.id
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                            : "bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-white"
                        }`}
                      >
                        <Icon className="h-3 w-3" /> {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {replyMode === "text" && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REPLIES.map((qr) => (
                      <button
                        key={qr}
                        type="button"
                        onClick={() => setTextInput(qr)}
                        className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-400 hover:text-white truncate max-w-[220px]"
                      >
                        ⚡ {qr}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Type a reply (free inside 24h window)..."
                      className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                      Send
                    </button>
                  </div>
                </>
              )}

              {replyMode === "buttons" && (
                <div className="space-y-2">
                  <input
                    type="text"
                    required
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Interactive message body (e.g. Would you like our 2026 price sheet?)"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      maxLength={20}
                      value={btn1}
                      onChange={(e) => setBtn1(e.target.value)}
                      placeholder="Button 1 (max 20 chars)"
                      className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      maxLength={20}
                      value={btn2}
                      onChange={(e) => setBtn2(e.target.value)}
                      placeholder="Button 2 (optional)"
                      className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      maxLength={20}
                      value={btn3}
                      onChange={(e) => setBtn3(e.target.value)}
                      placeholder="Button 3 (optional)"
                      className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Send Interactive Buttons
                  </button>
                </div>
              )}

              {replyMode === "list" && (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Menu prompt (e.g. Tap below to browse our wholesale catalogue)"
                      className="sm:col-span-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={20}
                      value={listButtonText}
                      onChange={(e) => setListButtonText(e.target.value)}
                      placeholder="Button label (max 20)"
                      className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {listRows.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                        <input
                          type="text"
                          maxLength={24}
                          value={row.title}
                          onChange={(e) => {
                            const next = [...listRows];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setListRows(next);
                          }}
                          placeholder={`Option ${idx + 1} title (max 24)`}
                          className="col-span-4 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          maxLength={72}
                          value={row.description}
                          onChange={(e) => {
                            const next = [...listRows];
                            next[idx] = { ...next[idx], description: e.target.value };
                            setListRows(next);
                          }}
                          placeholder="Short description (optional, max 72)"
                          className="col-span-7 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setListRows((prev) =>
                              prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                            )
                          }
                          className="col-span-1 flex justify-center text-zinc-500 hover:text-rose-400"
                          title="Remove row"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {listRows.length < 10 && (
                      <button
                        type="button"
                        onClick={() =>
                          setListRows((prev) => [...prev, { title: "", description: "" }])
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-800"
                      >
                        <Plus className="h-3 w-3" /> Add Menu Row ({listRows.length}/10)
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                      Send Interactive List Menu
                    </button>
                  </div>
                </div>
              )}

              {replyMode === "media" && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 transition">
                      {uploadingMedia ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {uploadingMedia ? "Uploading..." : "Upload Image / PDF / Video"}
                      <input
                        type="file"
                        accept="image/*,application/pdf,video/mp4"
                        onChange={handleMediaFileUpload}
                        disabled={uploadingMedia}
                        className="hidden"
                      />
                    </label>
                    {mediaFilename && (
                      <span className="text-[11px] text-emerald-300 truncate max-w-[260px]">
                        Attached: {mediaFilename}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={mediaType}
                      onChange={(e) => setMediaType(e.target.value as "image" | "document" | "video")}
                      className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
                    >
                      <option value="image">Image</option>
                      <option value="document">PDF / Document</option>
                      <option value="video">Video</option>
                    </select>
                    <input
                      type="url"
                      required
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder="https://... public media URL (or upload above)"
                      className="sm:col-span-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={mediaCaption}
                      onChange={(e) => setMediaCaption(e.target.value)}
                      placeholder="Optional caption..."
                      className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      disabled={sending || uploadingMedia}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                      Send Media
                    </button>
                  </div>
                </div>
              )}
            </form>
          </>
        )}
      </div>

      {/* Right Pane: CRM Profile Inspector (3 cols) */}
      <div className="lg:col-span-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-indigo-400" />
            CRM Inspector
          </span>
          {activeContact && (
            <span
              className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                activeContact.within24hWindow
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {activeContact.within24hWindow ? "24h OPEN" : "TEMPLATE ONLY"}
            </span>
          )}
        </div>

        {!activeContact ? (
          <div className="flex-1 flex items-center justify-center text-center text-[11px] text-zinc-500">
            Select a contact to view &amp; edit their CRM profile, tags, and internal team notes.
          </div>
        ) : (
          <div className="space-y-3 flex-1 flex flex-col">
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/60 p-2.5 space-y-1">
              <div className="text-[10px] uppercase text-zinc-500">Phone</div>
              <div className="text-xs font-mono font-semibold text-white">
                +{activeContact.phone}
              </div>
              <div className="text-[10px] text-zinc-400">
                {activeContact.messageCount} messages logged
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase text-zinc-500">
                Contact Name
              </label>
              <input
                type="text"
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                placeholder="Customer Name"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase text-zinc-500">
                CRM Tags (comma-separated)
              </label>
              <input
                type="text"
                value={editingTags}
                onChange={(e) => setEditingTags(e.target.value)}
                placeholder="B2B, VIP, Delhi"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1 flex-1 flex flex-col">
              <label className="text-[10px] uppercase text-zinc-500">
                Internal Team Notes
              </label>
              <textarea
                rows={5}
                value={editingNotes}
                onChange={(e) => setEditingNotes(e.target.value)}
                placeholder="Order preferences, dealer discount tier, follow-up reminders..."
                className="w-full flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none resize-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveTags}
              disabled={savingContact}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
            >
              {savingContact ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              Save CRM Profile
            </button>

            <div className="border-t border-zinc-800 pt-2.5 space-y-1.5">
              <div className="text-[10px] uppercase text-zinc-500">
                Canned Quick Replies
              </div>
              <div className="flex flex-wrap gap-1">
                {[
                  { label: "/pricing", text: "Hi! Here is our latest pricing & bulk dealer discount tiers. Let us know your required quantity!" },
                  { label: "/demo", text: "We'd love to show you a quick 10-minute walkthrough. What time works best for you today?" },
                  { label: "/dispatch", text: "Your order is packed and scheduled for dispatch! Tracking details will be shared shortly." },
                  { label: "/thanks", text: "Thank you for connecting with us! Feel free to message anytime if you need help." },
                ].map((qr) => (
                  <button
                    key={qr.label}
                    type="button"
                    onClick={() => {
                      setReplyMode("text");
                      setTextInput(qr.text);
                    }}
                    className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-mono text-emerald-300 hover:border-emerald-500/50"
                  >
                    {qr.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function WhatsAppBroadcastsView({
  accountId,
  templates,
  onNotice,
}: {
  accountId: string;
  templates: WaTemplate[];
  onNotice: (n: { type: "success" | "error"; text: string }) => void;
}) {
  const [campaigns, setCampaigns] = useState<WaCampaign[]>([]);
  const [loading, setLoading] = useState(false);

  // CSV Import State
  const [csvText, setCsvText] = useState("");
  const [defaultTags, setDefaultTags] = useState("Wholesale");
  const [importing, setImporting] = useState(false);

  // Campaign Builder State
  const [campName, setCampName] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [templateLang, setTemplateLang] = useState("en_US");
  const [bodyParamsRaw, setBodyParamsRaw] = useState("{{name}}, 2026");
  const [targetTag, setTargetTag] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [launching, setLaunching] = useState(false);
  const [retargetingKey, setRetargetingKey] = useState<string | null>(null);

  const handleRetargetCampaign = async (
    c: WaCampaign,
    segment: "read_no_reply" | "delivered_unread" | "replied" | "failed"
  ) => {
    const key = `${c.id}:${segment}`;
    setRetargetingKey(key);
    try {
      const res = await fetch("/v2/whatsapp/campaigns/retarget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: c.id,
          segment,
          sendImmediately: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Retarget launch failed");
      onNotice({
        type: "success",
        text: `Smart Retarget campaign "${data.campaign?.name}" launched for ${data.campaign?.totalRecipients || 0} contacts!`,
      });
      await loadCampaigns();
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Retarget failed",
      });
    } finally {
      setRetargetingKey(null);
    }
  };

  const loadCampaigns = useCallback(async () => {
    if (!accountId) return;
    setLoading(true);
    try {
      const res = await fetch(`/v2/whatsapp/campaigns?accountId=${encodeURIComponent(accountId)}`);
      const data = await res.json();
      setCampaigns(Array.isArray(data.items) ? (data.items as WaCampaign[]) : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const approvedTemplates = useMemo(
    () => templates.filter((t) => t.status?.toUpperCase() === "APPROVED"),
    [templates]
  );

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ""));
    reader.readAsText(file);
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId || !csvText.trim()) return;
    setImporting(true);
    try {
      const res = await fetch("/v2/whatsapp/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, csvText, defaultTags }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "CSV import failed");
      setCsvText("");
      onNotice({
        type: "success",
        text: `Imported ${data.imported} contacts (${data.skipped} skipped).`,
      });
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "CSV import failed",
      });
    } finally {
      setImporting(false);
    }
  };

  const handleLaunchCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId) return;
    setLaunching(true);
    try {
      const bodyParams = bodyParamsRaw
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      const res = await fetch("/v2/whatsapp/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          name: campName,
          templateName,
          templateLanguage: templateLang,
          bodyParams,
          targetTag: targetTag.trim() || undefined,
          scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
          sendImmediately: !scheduledAt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Campaign launch failed");
      setCampName("");
      onNotice({
        type: "success",
        text: scheduledAt
          ? "Broadcast campaign scheduled! 1-minute cron will dispatch automatically."
          : "Broadcast campaign launched! First batch dispatched immediately.",
      });
      await loadCampaigns();
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Campaign creation failed",
      });
    } finally {
      setLaunching(false);
    }
  };

  const handleCampaignAction = async (
    id: string,
    action: "pause" | "resume" | "run_now"
  ) => {
    const res = await fetch("/v2/whatsapp/campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) {
      onNotice({ type: "success", text: `Campaign ${action.replace("_", " ")} executed.` });
      await loadCampaigns();
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    const res = await fetch(`/v2/whatsapp/campaigns?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
    }
  };

  if (!accountId) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-xs text-zinc-400">
        Connect a WhatsApp account first to import contacts and launch Bulk Broadcasts.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: CSV Bulk Contact Importer */}
        <form
          onSubmit={handleImportCsv}
          className="lg:col-span-5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Upload className="h-4 w-4 text-emerald-400" />
              Bulk CSV Contact Import
            </h3>
            <label className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800">
              Upload .csv
              <input type="file" accept=".csv,.txt" onChange={handleCsvFile} className="hidden" />
            </label>
          </div>
          <p className="text-[11px] text-zinc-400">
            Paste rows as <code className="text-emerald-300">phone,name,tags</code> (country code
            included). Existing OPT-OUT flags are always preserved.
          </p>
          <textarea
            rows={5}
            required
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={`phone,name,tags\n919876543210,Aarav Sharma,Wholesale\n14155550192,Alex Rivera,VIP`}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-[11px] text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={defaultTags}
              onChange={(e) => setDefaultTags(e.target.value)}
              placeholder="Default tag (e.g. Wholesale)"
              className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={importing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              Import Contacts
            </button>
          </div>
        </form>

        {/* Right: Bulk Broadcast Campaign Builder */}
        <form
          onSubmit={handleLaunchCampaign}
          className="lg:col-span-7 rounded-xl border border-emerald-500/30 bg-zinc-950/80 p-5 space-y-3.5"
        >
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-emerald-400" />
            Launch Bulk Broadcast Campaign (0% Markup)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Campaign Name</label>
              <input
                type="text"
                required
                value={campName}
                onChange={(e) => setCampName(e.target.value)}
                placeholder="December Wholesale Catalog Drop"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Approved Meta Template
              </label>
              {approvedTemplates.length > 0 ? (
                <select
                  required
                  value={templateName}
                  onChange={(e) => {
                    const tpl = approvedTemplates.find((t) => t.name === e.target.value);
                    setTemplateName(e.target.value);
                    if (tpl?.language) setTemplateLang(tpl.language);
                  }}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                >
                  <option value="">Select approved template...</option>
                  {approvedTemplates.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.language})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="hello_world or template_name"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Body Params (supports {"{{name}}"})
              </label>
              <input
                type="text"
                value={bodyParamsRaw}
                onChange={(e) => setBodyParamsRaw(e.target.value)}
                placeholder="{{name}}, 2026"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Filter by CRM Tag (optional)
              </label>
              <input
                type="text"
                value={targetTag}
                onChange={(e) => setTargetTag(e.target.value)}
                placeholder="Blank = All Opted-In"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Schedule Time (optional)
              </label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-zinc-400">
              OPT-OUT contacts are automatically skipped. Rate-limited via 1-min cron.
            </span>
            <button
              type="submit"
              disabled={launching}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {launching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Megaphone className="h-3.5 w-3.5" />
              )}
              {scheduledAt ? "Schedule Broadcast" : "Launch Broadcast Now"}
            </button>
          </div>
        </form>
      </div>

      {/* Live Campaign Analytics List */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            Broadcast Campaigns &amp; Live Delivery Analytics ({campaigns.length})
          </h3>
          <button
            type="button"
            onClick={loadCampaigns}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {campaigns.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
            No broadcast campaigns launched yet. Import contacts above and launch your first
            campaign!
          </div>
        ) : (
          <div className="space-y-3">
            {campaigns.map((c) => {
              const processed = c.sentCount + c.failedCount + c.skippedOptOutCount;
              const pct =
                c.totalRecipients > 0
                  ? Math.min(100, Math.round((processed / c.totalRecipients) * 100))
                  : 0;
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{c.name}</span>
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                          {c.status}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400">
                        Template: {c.templateName} ({c.templateLanguage})
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {c.pendingCount > 0 && c.status !== "paused" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCampaignAction(c.id, "run_now")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-600/30"
                          >
                            <Play className="h-3 w-3" /> Send Batch
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCampaignAction(c.id, "pause")}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300 hover:text-white"
                          >
                            <Pause className="h-3 w-3" /> Pause
                          </button>
                        </>
                      )}
                      {c.status === "paused" && (
                        <button
                          type="button"
                          onClick={() => handleCampaignAction(c.id, "resume")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-200"
                        >
                          <Play className="h-3 w-3" /> Resume
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteCampaign(c.id)}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-950">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* 5-Stage Broadcast Funnel */}
                  {(() => {
                    const replied = c.repliedCount ?? 0;
                    const denom = Math.max(c.sentCount, 1);
                    const delPct = Math.min(100, Math.round((c.deliveredCount / denom) * 100));
                    const readPct = Math.min(100, Math.round((c.readCount / denom) * 100));
                    const repPct = Math.min(100, Math.round((replied / denom) * 100));
                    const failPct = Math.min(100, Math.round((c.failedCount / Math.max(c.totalRecipients, 1)) * 100));
                    return (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-[11px]">
                          {[
                            ["Sent", c.sentCount, `${c.totalRecipients} total`, "text-emerald-300", "bg-emerald-500"],
                            ["Delivered ✓✓", c.deliveredCount, `${delPct}%`, "text-teal-300", "bg-teal-400"],
                            ["Read ✓✓", c.readCount, `${readPct}%`, "text-sky-300", "bg-sky-400"],
                            ["Replied", replied, `${repPct}% conv`, "text-indigo-300", "bg-indigo-400"],
                            ["Opt-Out Skip", c.skippedOptOutCount, "protected", "text-amber-300", "bg-amber-400"],
                            ["Failed", c.failedCount, `${failPct}%`, "text-rose-300", "bg-rose-400"],
                          ].map(([label, val, sub, cls, barCls]) => (
                            <div
                              key={String(label)}
                              className="rounded-lg border border-zinc-800/80 bg-zinc-950/90 py-2 px-2 space-y-1"
                            >
                              <div className={`text-sm font-bold ${cls}`}>{val}</div>
                              <div className="text-[10px] font-medium text-zinc-300">{label}</div>
                              <div className="text-[9px] text-zinc-500">{sub}</div>
                              <div className="h-1 w-full rounded-full bg-zinc-800 overflow-hidden">
                                <div
                                  className={`h-full ${barCls}`}
                                  style={{
                                    width: `${
                                      label === "Sent"
                                        ? pct
                                        : label === "Delivered ✓✓"
                                        ? delPct
                                        : label === "Read ✓✓"
                                        ? readPct
                                        : label === "Replied"
                                        ? repPct
                                        : label === "Failed"
                                        ? failPct
                                        : c.skippedOptOutCount > 0
                                        ? 100
                                        : 0
                                    }%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* 1-Click Smart Retargeting Bar */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-zinc-800/70">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mr-1">
                            1-Click Smart Retarget:
                          </span>
                          {(
                            [
                              {
                                seg: "read_no_reply",
                                label: "Read, No Reply",
                                cls: "border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20",
                              },
                              {
                                seg: "delivered_unread",
                                label: "Delivered, Unread",
                                cls: "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20",
                              },
                              {
                                seg: "replied",
                                label: "Replied VIPs",
                                cls: "border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20",
                              },
                              {
                                seg: "failed",
                                label: "Retry Failed",
                                cls: "border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
                              },
                            ] as const
                          ).map((btn) => {
                            const busy = retargetingKey === `${c.id}:${btn.seg}`;
                            return (
                              <button
                                key={btn.seg}
                                type="button"
                                disabled={Boolean(retargetingKey)}
                                onClick={() => handleRetargetCampaign(c, btn.seg)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold transition disabled:opacity-50 ${btn.cls}`}
                              >
                                {busy ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Megaphone className="h-3 w-3" />
                                )}
                                {btn.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
