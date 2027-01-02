"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  GitBranch,
  Loader2,
  MessageSquare,
  Play,
  Plus,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Webhook,
  Zap,
} from "lucide-react";

type WaFlowNodeType =
  | "trigger"
  | "message"
  | "buttons"
  | "tag"
  | "webhook"
  | "ai_handoff";

interface WaFlowNode {
  id: string;
  type: WaFlowNodeType;
  label: string;
  x: number;
  y: number;
  data: {
    keywords?: string[];
    text?: string;
    buttons?: Array<{ id: string; title: string }>;
    tag?: string;
    webhookUrl?: string;
    note?: string;
  };
}

interface WaFlowEdge {
  id: string;
  source: string;
  target: string;
  condition?: string;
}

interface WaFlowItem {
  id: string;
  waAccountId: string;
  name: string;
  description: string;
  triggerKeywords: string[];
  active: boolean;
  nodes: WaFlowNode[];
  edges: WaFlowEdge[];
  runsCount: number;
}

interface StarterFlowTemplate {
  key: string;
  name: string;
  description: string;
  triggerKeywords: string[];
  nodes: WaFlowNode[];
  edges: WaFlowEdge[];
}

const NODE_STYLE: Record<
  WaFlowNodeType,
  { badge: string; border: string; icon: React.ReactNode; title: string }
> = {
  trigger: {
    badge: "bg-emerald-500/20 text-emerald-300",
    border: "border-emerald-500/50",
    icon: <Zap className="h-3.5 w-3.5 text-emerald-400" />,
    title: "Trigger",
  },
  message: {
    badge: "bg-sky-500/20 text-sky-300",
    border: "border-sky-500/40",
    icon: <MessageSquare className="h-3.5 w-3.5 text-sky-400" />,
    title: "Send Message",
  },
  buttons: {
    badge: "bg-indigo-500/20 text-indigo-300",
    border: "border-indigo-500/50",
    icon: <GitBranch className="h-3.5 w-3.5 text-indigo-400" />,
    title: "Quick Buttons",
  },
  tag: {
    badge: "bg-amber-500/20 text-amber-300",
    border: "border-amber-500/40",
    icon: <Tag className="h-3.5 w-3.5 text-amber-400" />,
    title: "CRM Tag",
  },
  webhook: {
    badge: "bg-fuchsia-500/20 text-fuchsia-300",
    border: "border-fuchsia-500/40",
    icon: <Webhook className="h-3.5 w-3.5 text-fuchsia-400" />,
    title: "HTTP Webhook",
  },
  ai_handoff: {
    badge: "bg-teal-500/20 text-teal-300",
    border: "border-teal-500/40",
    icon: <Bot className="h-3.5 w-3.5 text-teal-400" />,
    title: "AI / Human Handoff",
  },
};

export function WhatsAppFlowBuilder({
  accountId,
  onNotice,
}: {
  accountId: string;
  onNotice: (n: { type: "success" | "error"; text: string }) => void;
}) {
  const [flows, setFlows] = useState<WaFlowItem[]>([]);
  const [templates, setTemplates] = useState<StarterFlowTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Active editor state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("Lead Qualification Funnel");
  const [description, setDescription] = useState("");
  const [triggerCsv, setTriggerCsv] = useState("hi, hello, price");
  const [active, setActive] = useState(true);
  const [nodes, setNodes] = useState<WaFlowNode[]>([]);
  const [edges, setEdges] = useState<WaFlowEdge[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Dragging state
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<{
    nodeId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Edge connector quick form
  const [connectTargetId, setConnectTargetId] = useState("");
  const [connectCondition, setConnectCondition] = useState("");

  const loadFlows = useCallback(async () => {
    if (!accountId) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/v2/whatsapp/flows?accountId=${encodeURIComponent(accountId)}`
      );
      const data = await res.json();
      if (res.ok) {
        const list = Array.isArray(data.items) ? (data.items as WaFlowItem[]) : [];
        const tpls = Array.isArray(data.templates)
          ? (data.templates as StarterFlowTemplate[])
          : [];
        setFlows(list);
        setTemplates(tpls);

        // Auto-load first saved flow or first starter template on initial mount
        if (nodes.length === 0) {
          if (list[0]) {
            setEditingId(list[0].id);
            setName(list[0].name);
            setDescription(list[0].description);
            setTriggerCsv(list[0].triggerKeywords.join(", "));
            setActive(list[0].active);
            setNodes(list[0].nodes);
            setEdges(list[0].edges);
            setSelectedNodeId(list[0].nodes[0]?.id || null);
          } else if (tpls[0]) {
            setEditingId(undefined);
            setName(tpls[0].name);
            setDescription(tpls[0].description);
            setTriggerCsv(tpls[0].triggerKeywords.join(", "));
            setActive(true);
            setNodes(tpls[0].nodes);
            setEdges(tpls[0].edges);
            setSelectedNodeId(tpls[0].nodes[0]?.id || null);
          }
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  useEffect(() => {
    loadFlows();
  }, [loadFlows]);

  const loadIntoEditor = (f: WaFlowItem) => {
    setEditingId(f.id);
    setName(f.name);
    setDescription(f.description);
    setTriggerCsv(f.triggerKeywords.join(", "));
    setActive(f.active);
    setNodes(f.nodes);
    setEdges(f.edges);
    setSelectedNodeId(f.nodes[0]?.id || null);
  };

  const applyStarterTemplate = (t: StarterFlowTemplate) => {
    setEditingId(undefined);
    setName(t.name);
    setDescription(t.description);
    setTriggerCsv(t.triggerKeywords.join(", "));
    setActive(true);
    setNodes(JSON.parse(JSON.stringify(t.nodes)));
    setEdges(JSON.parse(JSON.stringify(t.edges)));
    setSelectedNodeId(t.nodes[0]?.id || null);
    onNotice({ type: "success", text: `Loaded "${t.name}" onto the canvas.` });
  };

  const handleAddNode = (type: WaFlowNodeType) => {
    const id = `n_${Date.now().toString(36).slice(-4)}`;
    const offset = (nodes.length % 5) * 40;
    const newNode: WaFlowNode = {
      id,
      type,
      label: NODE_STYLE[type].title,
      x: 160 + offset,
      y: 80 + offset,
      data:
        type === "message"
          ? { text: "Hello! How can we help you today?" }
          : type === "buttons"
          ? {
              text: "Choose an option below:",
              buttons: [
                { id: "opt1", title: "Option 1" },
                { id: "opt2", title: "Option 2" },
              ],
            }
          : type === "tag"
          ? { tag: "Qualified-Lead" }
          : type === "webhook"
          ? { webhookUrl: "https://" }
          : type === "ai_handoff"
          ? { note: "Connecting you to our specialist..." }
          : { keywords: ["hi"] },
    };
    setNodes((prev) => [...prev, newNode]);
    if (selectedNodeId) {
      setEdges((prev) => [
        ...prev,
        { id: `e_${Date.now().toString(36)}`, source: selectedNodeId, target: id },
      ]);
    }
    setSelectedNodeId(id);
  };

  const handleDeleteNode = (nodeId: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) =>
      prev.filter((e) => e.source !== nodeId && e.target !== nodeId)
    );
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  const handleSaveFlow = async () => {
    if (!accountId || !name.trim()) return;
    setSaving(true);
    try {
      const keywords = triggerCsv
        .split(",")
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
      const res = await fetch("/v2/whatsapp/flows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          accountId,
          name: name.trim(),
          description: description.trim(),
          triggerKeywords: keywords.length > 0 ? keywords : ["hi"],
          active,
          nodes,
          edges,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save flow");
      setEditingId(data.flow?.id);
      onNotice({
        type: "success",
        text: `Flow "${data.flow?.name}" saved${active ? " & LIVE on webhook" : " (paused)"}!`,
      });
      await loadFlows();
    } catch (err) {
      onNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Save failed",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFlow = async (flow: WaFlowItem) => {
    const res = await fetch("/v2/whatsapp/flows", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: flow.id, active: !flow.active }),
    });
    if (res.ok) {
      onNotice({
        type: "success",
        text: `Flow "${flow.name}" ${!flow.active ? "activated" : "paused"}.`,
      });
      await loadFlows();
    }
  };

  const handleDeleteFlow = async (flowId: string) => {
    const res = await fetch(`/v2/whatsapp/flows?id=${encodeURIComponent(flowId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (editingId === flowId) setEditingId(undefined);
      onNotice({ type: "success", text: "Flow deleted." });
      await loadFlows();
    }
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;

  const updateSelectedNode = (patch: Partial<WaFlowNode>) => {
    if (!selectedNodeId) return;
    setNodes((prev) =>
      prev.map((n) => (n.id === selectedNodeId ? { ...n, ...patch } : n))
    );
  };

  const updateSelectedNodeData = (patch: Partial<WaFlowNode["data"]>) => {
    if (!selectedNodeId) return;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === selectedNodeId ? { ...n, data: { ...n.data, ...patch } } : n
      )
    );
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const nextX = Math.max(
      12,
      Math.min(1020, e.clientX - rect.left + canvasRef.current.scrollLeft - dragging.offsetX)
    );
    const nextY = Math.max(
      12,
      Math.min(460, e.clientY - rect.top + canvasRef.current.scrollTop - dragging.offsetY)
    );
    setNodes((prev) =>
      prev.map((n) =>
        n.id === dragging.nodeId
          ? { ...n, x: Math.round(nextX), y: Math.round(nextY) }
          : n
      )
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Bar: Starter Templates + Saved Flows */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              1-Click Visual Chatbot Templates
            </h2>
            <span className="text-3xs text-zinc-400">
              Click any template to load onto canvas
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {templates.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => applyStarterTemplate(t)}
                className="text-left rounded-lg border border-zinc-800 bg-zinc-950/80 p-2.5 hover:border-emerald-500/50 transition space-y-1"
              >
                <div className="text-xs font-semibold text-zinc-100">{t.name}</div>
                <p className="text-3xs text-zinc-400 line-clamp-2">
                  {t.description}
                </p>
                <div className="text-3xs text-emerald-400 font-mono">
                  Triggers: {t.triggerKeywords.slice(0, 3).join(", ")}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-100">
              Saved Flows ({flows.length})
            </h2>
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-400" />}
          </div>
          {flows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-800 p-4 text-center text-2xs text-zinc-500">
              No saved flows yet. Customize a template below and click Save &amp; Activate!
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[130px] overflow-y-auto pr-1">
              {flows.map((f) => (
                <div
                  key={f.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                    editingId === f.id
                      ? "border-emerald-500/50 bg-emerald-500/10"
                      : "border-zinc-800 bg-zinc-950/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadIntoEditor(f)}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="font-semibold text-zinc-100 truncate">{f.name}</div>
                    <div className="text-3xs text-zinc-400 truncate">
                      {f.runsCount} runs • {f.nodes.length} nodes
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFlow(f)}
                    className={`rounded-full px-2 py-0.5 text-3xs font-bold ${
                      f.active
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-zinc-850 text-zinc-400"
                    }`}
                  >
                    {f.active ? "LIVE" : "PAUSED"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteFlow(f.id)}
                    className="text-zinc-500 hover:text-rose-400 p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Flow Metadata & Add Node Toolbar */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Flow Name"
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-100 min-w-[180px]"
          />
          <input
            type="text"
            value={triggerCsv}
            onChange={(e) => setTriggerCsv(e.target.value)}
            placeholder="Trigger keywords (hi, price, *)"
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-200 min-w-[180px]"
          />
          <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-950 text-emerald-500"
            />
            Active on Webhook
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["message", "+ Message"],
              ["buttons", "+ Buttons"],
              ["tag", "+ CRM Tag"],
              ["webhook", "+ Webhook"],
              ["ai_handoff", "+ AI Handoff"],
            ] as const
          ).map(([t, lbl]) => (
            <button
              key={t}
              type="button"
              onClick={() => handleAddNode(t)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-2xs font-medium text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-300 transition"
            >
              {lbl}
            </button>
          ))}
          <button
            type="button"
            onClick={handleSaveFlow}
            disabled={saving || !accountId}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save Flow
          </button>
        </div>
      </div>

      {/* Main Split: Drag-and-Drop SVG Canvas (8 cols) + Node Inspector (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDragging(null)}
          onPointerLeave={() => setDragging(null)}
          className="lg:col-span-8 relative h-[480px] overflow-auto rounded-xl border border-zinc-800 bg-zinc-950 bg-[radial-gradient(var(--color-zinc-700)_1px,transparent_1px)] [background-size:18px_18px] select-none"
        >
          <div className="relative w-[1120px] h-[460px]">
            {/* SVG Bezier Connections */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {edges.map((edge) => {
                const src = nodes.find((n) => n.id === edge.source);
                const tgt = nodes.find((n) => n.id === edge.target);
                if (!src || !tgt) return null;
                const x1 = src.x + 210;
                const y1 = src.y + 42;
                const x2 = tgt.x;
                const y2 = tgt.y + 42;
                const dx = Math.max(50, Math.abs(x2 - x1) * 0.5);
                const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2;
                return (
                  <g key={edge.id}>
                    <path
                      d={path}
                      fill="none"
                      stroke="#12a87b"
                      strokeOpacity="0.65"
                      strokeWidth="2.2"
                    />
                    <circle cx={x2} cy={y2} r="3.5" fill="#12a87b" />
                    {edge.condition && (
                      <g>
                        <rect
                          x={midX - 48}
                          y={midY - 11}
                          width="96"
                          height="20"
                          rx="6"
                          fill="#ffffff"
                          stroke="var(--color-zinc-700)"
                          strokeWidth="1"
                        />
                        <text
                          x={midX}
                          y={midY + 3}
                          textAnchor="middle"
                          fill="var(--color-indigo-300)"
                          fontSize="11"
                          fontWeight="600"
                        >
                          {edge.condition.slice(0, 14)}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Draggable Nodes */}
            {nodes.map((node) => {
              const st = NODE_STYLE[node.type] || NODE_STYLE.message;
              const isSelected = selectedNodeId === node.id;
              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => {
                    setSelectedNodeId(node.id);
                    const rect = e.currentTarget.getBoundingClientRect();
                    setDragging({
                      nodeId: node.id,
                      offsetX: e.clientX - rect.left,
                      offsetY: e.clientY - rect.top,
                    });
                  }}
                  style={{ left: node.x, top: node.y }}
                  className={`absolute w-[210px] rounded-xl border bg-zinc-900/95 p-3 shadow-lg cursor-grab active:cursor-grabbing transition-shadow ${
                    isSelected
                      ? "border-emerald-400 ring-2 ring-emerald-500/30 z-20"
                      : `${st.border} z-10 hover:border-zinc-500`
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-2xs font-bold text-zinc-100 truncate">
                      {st.icon}
                      {node.label}
                    </span>
                    <span className={`rounded px-1.5 py-0.5 text-3xs font-bold uppercase ${st.badge}`}>
                      {node.type.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-3xs text-zinc-400 line-clamp-2 leading-snug">
                    {node.type === "trigger"
                      ? `Keywords: ${(node.data.keywords || []).join(", ") || triggerCsv}`
                      : node.type === "tag"
                      ? `Add CRM Tag: ${node.data.tag || "—"}`
                      : node.type === "webhook"
                      ? node.data.webhookUrl || "POST webhook URL"
                      : node.type === "ai_handoff"
                      ? node.data.note || "Hand off to AI / Team"
                      : node.data.text || "Click to edit message..."}
                  </p>
                  {node.type === "buttons" && node.data.buttons && node.data.buttons.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {node.data.buttons.map((b, i) => (
                        <span
                          key={i}
                          className="rounded bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 text-3xs text-indigo-200"
                        >
                          {b.title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right-Side Node Inspector */}
        <div className="lg:col-span-4 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3 h-[480px] overflow-y-auto">
          {!selectedNode ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-xs text-zinc-500 space-y-2">
              <Play className="h-6 w-6 text-emerald-400/50" />
              <p>Click any node on the canvas to inspect or edit it, or drag nodes to rearrange your flow.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <span className="text-xs font-bold text-zinc-100">
                  Node Inspector ({selectedNode.type})
                </span>
                {selectedNode.type !== "trigger" && (
                  <button
                    type="button"
                    onClick={() => handleDeleteNode(selectedNode.id)}
                    className="inline-flex items-center gap-1 rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-3xs text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-3xs uppercase text-zinc-500">Node Label</label>
                <input
                  type="text"
                  value={selectedNode.label}
                  onChange={(e) => updateSelectedNode({ label: e.target.value })}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                />
              </div>

              {(selectedNode.type === "message" || selectedNode.type === "buttons") && (
                <div className="space-y-1">
                  <label className="text-3xs uppercase text-zinc-500">
                    WhatsApp Message Text
                  </label>
                  <textarea
                    rows={3}
                    value={selectedNode.data.text || ""}
                    onChange={(e) => updateSelectedNodeData({ text: e.target.value })}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                </div>
              )}

              {selectedNode.type === "buttons" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-3xs uppercase text-zinc-500">
                      Reply Buttons (max 3)
                    </label>
                    {(selectedNode.data.buttons || []).length < 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedNodeData({
                            buttons: [
                              ...(selectedNode.data.buttons || []),
                              {
                                id: `btn_${Date.now().toString(36).slice(-3)}`,
                                title: "New Option",
                              },
                            ],
                          })
                        }
                        className="text-3xs text-emerald-400 hover:underline inline-flex items-center gap-0.5"
                      >
                        <Plus className="h-3 w-3" /> Add Button
                      </button>
                    )}
                  </div>
                  {(selectedNode.data.buttons || []).map((b, idx) => (
                    <div key={b.id} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={b.title}
                        onChange={(e) => {
                          const next = [...(selectedNode.data.buttons || [])];
                          next[idx] = { ...b, title: e.target.value.slice(0, 20) };
                          updateSelectedNodeData({ buttons: next });
                        }}
                        className="flex-1 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedNodeData({
                            buttons: (selectedNode.data.buttons || []).filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {selectedNode.type === "tag" && (
                <div className="space-y-1">
                  <label className="text-3xs uppercase text-zinc-500">
                    CRM Tag to Apply
                  </label>
                  <input
                    type="text"
                    value={selectedNode.data.tag || ""}
                    onChange={(e) => updateSelectedNodeData({ tag: e.target.value })}
                    placeholder="e.g. B2B-Lead"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                </div>
              )}

              {selectedNode.type === "webhook" && (
                <div className="space-y-1">
                  <label className="text-3xs uppercase text-zinc-500">
                    POST Webhook URL
                  </label>
                  <input
                    type="url"
                    value={selectedNode.data.webhookUrl || ""}
                    onChange={(e) =>
                      updateSelectedNodeData({ webhookUrl: e.target.value })
                    }
                    placeholder="https://hooks.zapier.com/..."
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                </div>
              )}

              {selectedNode.type === "ai_handoff" && (
                <div className="space-y-1">
                  <label className="text-3xs uppercase text-zinc-500">
                    Handoff Message (optional)
                  </label>
                  <input
                    type="text"
                    value={selectedNode.data.note || ""}
                    onChange={(e) => updateSelectedNodeData({ note: e.target.value })}
                    placeholder="Connecting you to our specialist..."
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                </div>
              )}

              {/* Outgoing Connections */}
              <div className="border-t border-zinc-800 pt-3 space-y-2">
                <label className="text-3xs uppercase text-zinc-500 block">
                  Outgoing Connections
                </label>
                {edges
                  .filter((e) => e.source === selectedNode.id)
                  .map((edge) => {
                    const target = nodes.find((n) => n.id === edge.target);
                    return (
                      <div
                        key={edge.id}
                        className="flex items-center justify-between gap-2 rounded bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-2xs"
                      >
                        <span className="truncate text-zinc-200">
                          → {target?.label || edge.target}
                          {edge.condition ? (
                            <span className="ml-1 text-indigo-300">
                              [{edge.condition}]
                            </span>
                          ) : null}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEdges((prev) => prev.filter((x) => x.id !== edge.id))
                          }
                          className="text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}

                <div className="flex flex-col gap-1.5 pt-1">
                  <select
                    value={connectTargetId}
                    onChange={(e) => setConnectTargetId(e.target.value)}
                    className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-2xs text-zinc-100"
                  >
                    <option value="">Connect to next node...</option>
                    {nodes
                      .filter((n) => n.id !== selectedNode.id)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.label} ({n.type})
                        </option>
                      ))}
                  </select>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={connectCondition}
                      onChange={(e) => setConnectCondition(e.target.value)}
                      placeholder="Condition (button label, optional)"
                      className="flex-1 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-2xs text-zinc-100"
                    />
                    <button
                      type="button"
                      disabled={!connectTargetId}
                      onClick={() => {
                        if (!connectTargetId) return;
                        setEdges((prev) => [
                          ...prev,
                          {
                            id: `e_${Date.now().toString(36)}`,
                            source: selectedNode.id,
                            target: connectTargetId,
                            condition: connectCondition.trim() || undefined,
                          },
                        ]);
                        setConnectTargetId("");
                        setConnectCondition("");
                      }}
                      className="rounded bg-indigo-600 px-2.5 py-1 text-2xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
                    >
                      Link
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
