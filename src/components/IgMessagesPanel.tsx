"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Mail, RefreshCw, Send } from "lucide-react";

interface AccountOption {
  id: string;
  platform: string;
  username: string;
  fullname: string;
}

interface DmMessage {
  id: string;
  text: string;
  fromId: string;
  fromUsername: string;
  isFromSelf: boolean;
  createdAt: string;
}

interface DmConversation {
  id: string;
  updatedAt: string;
  participantId: string;
  participantUsername: string;
  messages: DmMessage[];
}

function fmtTime(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function IgMessagesPanel({
  accounts,
  onOpenConnect,
}: {
  accounts: AccountOption[];
  onOpenConnect: () => void;
}) {
  const igAccounts = useMemo(
    () => accounts.filter((a) => a.platform === "instagram"),
    [accounts]
  );

  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [conversations, setConversations] = useState<DmConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  useEffect(() => {
    if (!selectedAccountId && igAccounts.length > 0) {
      setSelectedAccountId(igAccounts[0].id);
    }
  }, [igAccounts, selectedAccountId]);

  async function loadConversations(accountId: string) {
    if (!accountId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/dashboard/ig-messages?accountId=${encodeURIComponent(
          accountId
        )}&limit=20`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load DMs");
      const list: DmConversation[] = data.conversations || [];
      setConversations(list);
      if (list.length > 0 && !list.some((c) => c.id === selectedConvId)) {
        setSelectedConvId(list[0].id);
      }
    } catch (err) {
      setConversations([]);
      setError(err instanceof Error ? err.message : "Failed to load DMs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (selectedAccountId) {
      loadConversations(selectedAccountId);
    }
  }, [selectedAccountId]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) || null,
    [conversations, selectedConvId]
  );

  async function handleSend() {
    const clean = draft.trim();
    if (!clean || !selectedAccountId || !activeConv?.participantId) return;
    setSending(true);
    setSendError("");
    try {
      const res = await fetch("/api/dashboard/ig-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          recipientId: activeConv.participantId,
          text: clean,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send message");
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? {
                ...c,
                updatedAt: new Date().toISOString(),
                messages: [
                  ...c.messages,
                  {
                    id: data.sent?.messageId || `local-${Date.now()}`,
                    text: clean,
                    fromId: "self",
                    fromUsername: "You",
                    isFromSelf: true,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : c
        )
      );
      setDraft("");
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  }

  if (igAccounts.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 p-10 text-center space-y-3">
        <Mail className="h-8 w-8 text-pink-400 mx-auto" />
        <h3 className="text-sm font-semibold text-zinc-100">
          No Instagram Account Connected
        </h3>
        <p className="text-xs text-zinc-400 max-w-md mx-auto">
          Connect an Instagram Business or Creator account to read and reply to
          Instagram Direct Messages directly from FlowCrisp.
        </p>
        <button
          type="button"
          onClick={onOpenConnect}
          className="inline-flex items-center gap-2 rounded-lg bg-pink-600 px-4 py-2 text-xs font-semibold text-white hover:bg-pink-700"
        >
          Connect Instagram Account
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 flex items-center gap-2">
            <Mail className="h-5 w-5 text-pink-400" />
            Instagram DM Inbox
          </h2>
          <p className="text-xs text-zinc-400">
            Read and reply to Instagram Direct Messages using official Meta Graph API (instagram_manage_messages).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-100 focus:border-pink-500 focus:outline-none"
          >
            {igAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                @{acc.username || acc.fullname}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadConversations(selectedAccountId)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-850 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Conversations list */}
        <div className="lg:col-span-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 space-y-2 max-h-[540px] overflow-y-auto">
          <p className="text-xs font-semibold text-zinc-300 px-1">
            Conversations ({conversations.length})
          </p>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-zinc-400 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-pink-400" />
              Loading DMs...
            </div>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              No recent Instagram DM threads found.
            </p>
          ) : (
            conversations.map((conv) => {
              const last = conv.messages[conv.messages.length - 1];
              const active = conv.id === selectedConvId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedConvId(conv.id)}
                  className={`w-full text-left rounded-xl border p-2.5 transition ${
                    active
                      ? "border-pink-500 bg-pink-500/10"
                      : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-100 truncate">
                      @{conv.participantUsername}
                    </span>
                    <span className="text-3xs text-zinc-500 shrink-0">
                      {fmtTime(conv.updatedAt)}
                    </span>
                  </div>
                  <p className="text-2xs text-zinc-400 truncate mt-1">
                    {last?.text || "(Media / attachment)"}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Message thread + reply */}
        <div className="lg:col-span-8 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-col min-h-[420px] max-h-[540px]">
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center text-xs text-zinc-500">
              Select a conversation on the left to view messages and reply.
            </div>
          ) : (
            <>
              <div className="border-b border-zinc-800 pb-2.5 mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">
                    @{activeConv.participantUsername}
                  </h3>
                  <p className="text-2xs text-zinc-500">
                    Last updated {fmtTime(activeConv.updatedAt)}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {activeConv.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.isFromSelf ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        m.isFromSelf
                          ? "bg-pink-600 text-white"
                          : "bg-zinc-850 text-zinc-100"
                      }`}
                    >
                      {m.text || <span className="italic opacity-70">(Media message)</span>}
                    </div>
                    <span className="text-3xs text-zinc-500 mt-0.5 px-1">
                      {fmtTime(m.createdAt)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 pt-3 border-t border-zinc-800 space-y-1.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={`Message @${activeConv.participantUsername}...`}
                    className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={sending || !draft.trim()}
                    onClick={handleSend}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-pink-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-pink-700 disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Send
                  </button>
                </div>
                {sendError && (
                  <p className="text-2xs text-red-400">{sendError}</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
