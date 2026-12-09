"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Sparkles,
  Plus,
  Trash2,
  Copy,
  ChevronLeft,
  ChevronRight,
  Download,
  Send,
  Save,
  FolderOpen,
  Layers,
  Wand2,
  PlayCircle,
  Palette,
  RefreshCw,
  Pencil,
} from "lucide-react";
import {
  ASPECT_SPECS,
  CAROUSEL_THEMES,
  DEFAULT_BRAND_KIT,
  STARTER_CAROUSEL,
  THEME_LIST,
  type CarouselAspect,
  type CarouselBrandKit,
  type CarouselFontStyle,
  type CarouselProject,
  type CarouselSlide,
  type CarouselSlideType,
  type CarouselThemeId,
  type CarouselTone,
} from "@/lib/carousel";
import { renderSlideToBlob } from "@/lib/carouselCanvas";

interface CarouselStudioProps {
  onSendToCompose: (mediaUrls: string[], caption: string, title: string) => void;
  showToast: (type: "success" | "error", text: string) => void;
}

type InspectorTab = "edit" | "design" | "ai";

export default function CarouselStudio({
  onSendToCompose,
  showToast,
}: CarouselStudioProps) {
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("edit");
  const [projectId, setProjectId] = useState<string>("");
  const [title, setTitle] = useState<string>(STARTER_CAROUSEL.title);
  const [topic, setTopic] = useState<string>(STARTER_CAROUSEL.topic);
  const [youtubeUrl, setYoutubeUrl] = useState<string>("");
  const [slideCount, setSlideCount] = useState<number>(6);
  const [tone, setTone] = useState<CarouselTone>("educational");

  const [themeId, setThemeId] = useState<CarouselThemeId>(STARTER_CAROUSEL.themeId);
  const [aspectRatio, setAspectRatio] = useState<CarouselAspect>(
    STARTER_CAROUSEL.aspectRatio
  );
  const [brandKit, setBrandKit] = useState<CarouselBrandKit>(DEFAULT_BRAND_KIT);
  const [slides, setSlides] = useState<CarouselSlide[]>(STARTER_CAROUSEL.slides);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [caption, setCaption] = useState<string>(STARTER_CAROUSEL.caption);

  const [savedProjects, setSavedProjects] = useState<CarouselProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState<boolean>(false);
  const [showSavedDrawer, setShowSavedDrawer] = useState<boolean>(false);

  const [generating, setGenerating] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [exporting, setExporting] = useState<string | null>(null);

  const loadSavedProjects = useCallback(async () => {
    setLoadingProjects(true);
    try {
      const res = await fetch("/api/carousel/projects");
      if (res.ok) {
        const data = (await res.json()) as { projects?: CarouselProject[] };
        setSavedProjects(data.projects || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    loadSavedProjects();
  }, [loadSavedProjects]);

  const activeSlide = slides[activeIndex] || slides[0];
  const theme = CAROUSEL_THEMES[themeId] || CAROUSEL_THEMES.midnight_indigo;
  const effectiveAccent = brandKit.accentOverride?.trim() || theme.accent;

  const updateSlide = (idx: number, patch: Partial<CarouselSlide>) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const addSlide = () => {
    if (slides.length >= 12) {
      showToast("error", "Maximum 12 slides per carousel.");
      return;
    }
    const newSlide: CarouselSlide = {
      id: `slide_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      type: "content",
      eyebrow: `${String(slides.length).padStart(2, "0")} • KEY POINT`,
      headline: "Add your next big insight here",
      body: "Keep each slide focused on one clear, actionable idea so readers keep swiping.",
      highlight: "Pro tip: 1 slide = 1 clear takeaway.",
    };
    const insertAt = Math.max(1, slides.length - 1);
    const next = [...slides];
    next.splice(insertAt, 0, newSlide);
    setSlides(next);
    setActiveIndex(insertAt);
    setInspectorTab("edit");
  };

  const duplicateSlide = (idx: number) => {
    if (slides.length >= 12) {
      showToast("error", "Maximum 12 slides per carousel.");
      return;
    }
    const copy: CarouselSlide = {
      ...slides[idx],
      id: `slide_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    };
    const next = [...slides];
    next.splice(idx + 1, 0, copy);
    setSlides(next);
    setActiveIndex(idx + 1);
    setInspectorTab("edit");
  };

  const deleteSlide = (idx: number) => {
    if (slides.length <= 2) {
      showToast("error", "A carousel needs at least 2 slides.");
      return;
    }
    const next = slides.filter((_, i) => i !== idx);
    setSlides(next);
    setActiveIndex(Math.min(idx, next.length - 1));
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setSlides(next);
    setActiveIndex(target);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() && !youtubeUrl.trim()) {
      showToast("error", "Enter a topic/prompt or paste a YouTube video URL.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/carousel/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          youtubeUrl: youtubeUrl.trim(),
          slideCount,
          tone,
          brandHandle: brandKit.brandHandle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Failed to generate carousel.");
        return;
      }
      setProjectId("");
      setTitle(data.title || topic.trim() || "New Carousel");
      setTopic(data.topic || topic.trim());
      setSlides(data.slides || []);
      setCaption(data.caption || "");
      setActiveIndex(0);
      setInspectorTab("edit");
      showToast(
        "success",
        `Generated ${data.slides?.length || slideCount} slides — edit any slide live!`
      );
    } catch {
      showToast("error", "Network error while generating carousel.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveProject = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/carousel/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: projectId || undefined,
          title: title.trim() || "Untitled Carousel",
          topic: topic.trim(),
          themeId,
          aspectRatio,
          brandKit,
          slides,
          caption,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Failed to save project.");
        return;
      }
      setProjectId(data.id);
      showToast("success", "Carousel saved to your FlowCrisp workspace!");
      loadSavedProjects();
    } catch {
      showToast("error", "Failed to save carousel project.");
    } finally {
      setSaving(false);
    }
  };

  const handleLoadProject = (proj: CarouselProject) => {
    setProjectId(proj.id);
    setTitle(proj.title);
    setTopic(proj.topic);
    setThemeId(proj.themeId);
    setAspectRatio(proj.aspectRatio);
    setBrandKit({ ...DEFAULT_BRAND_KIT, ...proj.brandKit });
    setSlides(proj.slides.length ? proj.slides : STARTER_CAROUSEL.slides);
    setCaption(proj.caption || "");
    setActiveIndex(0);
    setShowSavedDrawer(false);
    setInspectorTab("edit");
    showToast("success", `Loaded "${proj.title}"`);
  };

  const handleDeleteProject = async (id: string) => {
    try {
      const res = await fetch(`/api/carousel/projects?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (projectId === id) setProjectId("");
        setSavedProjects((prev) => prev.filter((p) => p.id !== id));
        showToast("success", "Deleted saved carousel.");
      }
    } catch {
      showToast("error", "Failed to delete project.");
    }
  };

  const handleNewBlank = () => {
    setProjectId("");
    setTitle(STARTER_CAROUSEL.title);
    setTopic(STARTER_CAROUSEL.topic);
    setYoutubeUrl("");
    setSlides(STARTER_CAROUSEL.slides);
    setCaption(STARTER_CAROUSEL.caption);
    setActiveIndex(0);
    setInspectorTab("ai");
    showToast("success", "Started a fresh carousel draft.");
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownloadCurrent = async () => {
    if (!activeSlide) return;
    setExporting("Rendering PNG...");
    try {
      const blob = await renderSlideToBlob({
        slide: activeSlide,
        slideIndex: activeIndex,
        totalSlides: slides.length,
        themeId,
        aspectRatio,
        brandKit,
      });
      const slug = (title || "flowcrisp-carousel")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 32);
      triggerDownload(blob, `${slug}-slide-${activeIndex + 1}.png`);
      showToast("success", `Downloaded Slide ${activeIndex + 1} (1080px PNG).`);
    } catch {
      showToast("error", "Failed to export PNG.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadAll = async () => {
    setExporting(`Exporting 1/${slides.length}...`);
    try {
      const slug = (title || "flowcrisp-carousel")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 32);
      for (let i = 0; i < slides.length; i++) {
        setExporting(`Exporting ${i + 1}/${slides.length}...`);
        const blob = await renderSlideToBlob({
          slide: slides[i],
          slideIndex: i,
          totalSlides: slides.length,
          themeId,
          aspectRatio,
          brandKit,
        });
        triggerDownload(blob, `${slug}-slide-${String(i + 1).padStart(2, "0")}.png`);
        await new Promise((r) => setTimeout(r, 180));
      }
      showToast("success", `Exported all ${slides.length} slides as high-res PNGs!`);
    } catch {
      showToast("error", "Failed to export all slides.");
    } finally {
      setExporting(null);
    }
  };

  const handleSendToSocial = async () => {
    if (slides.length === 0) return;
    setExporting(`Rendering & uploading 1/${slides.length}...`);
    try {
      const uploadedUrls: string[] = [];
      const slug = (title || "carousel")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 28);

      for (let i = 0; i < slides.length; i++) {
        setExporting(`Uploading slide ${i + 1}/${slides.length}...`);
        const blob = await renderSlideToBlob({
          slide: slides[i],
          slideIndex: i,
          totalSlides: slides.length,
          themeId,
          aspectRatio,
          brandKit,
        });

        const file = new File(
          [blob],
          `${slug}-slide-${String(i + 1).padStart(2, "0")}.png`,
          { type: "image/png" }
        );
        const fd = new FormData();
        fd.append("file", file);

        const res = await fetch("/api/media/upload", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok || !data.url) {
          throw new Error(data.error || `Upload failed on slide ${i + 1}`);
        }
        uploadedUrls.push(String(data.url));
      }

      onSendToCompose(uploadedUrls, caption, title);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to send carousel to Compose."
      );
    } finally {
      setExporting(null);
    }
  };

  const previewAspectClass =
    aspectRatio === "4:5"
      ? "aspect-[4/5] max-w-[340px]"
      : aspectRatio === "1:1"
      ? "aspect-square max-w-[350px]"
      : "aspect-[9/16] max-w-[260px]";

  const previewFontClass =
    brandKit.fontStyle === "serif"
      ? "font-serif"
      : brandKit.fontStyle === "display"
      ? "font-black tracking-tight"
      : "font-sans";

  return (
    <div className="space-y-4">
      {/* Compact Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-white shadow-lg shadow-indigo-500/20">
            <Layers className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white truncate">
                AI Carousel &amp; Visual Studio
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                LIVE
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Live side-by-side preview — edit text or themes on the right and watch your slide update instantly.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSavedDrawer((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <FolderOpen className="h-3.5 w-3.5 text-indigo-400" />
            Saved ({savedProjects.length})
          </button>

          <button
            type="button"
            onClick={handleNewBlank}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>

          <button
            type="button"
            onClick={handleSaveProject}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5 text-emerald-400" />
            {saving ? "Saving..." : projectId ? "Update" : "Save"}
          </button>

          <button
            type="button"
            onClick={handleDownloadAll}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export PNGs
          </button>

          <button
            type="button"
            onClick={handleSendToSocial}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {exporting ? exporting : "Send to FlowCrisp Social"}
          </button>
        </div>
      </div>

      {/* Saved Projects Drawer */}
      {showSavedDrawer && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Saved Carousel Projects
            </h3>
            <button
              type="button"
              onClick={loadSavedProjects}
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingProjects ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
          {savedProjects.length === 0 ? (
            <p className="text-xs text-zinc-400">
              No saved carousels yet. Click &ldquo;Save&rdquo; to store your draft here.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {savedProjects.map((proj) => (
                <div
                  key={proj.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${
                    proj.id === projectId
                      ? "border-indigo-500/50 bg-indigo-500/10"
                      : "border-zinc-800 bg-zinc-950/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleLoadProject(proj)}
                    className="min-w-0 text-left flex-1"
                  >
                    <p className="truncate text-xs font-semibold text-white">
                      {proj.title}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {proj.slides.length} slides • {proj.aspectRatio} •{" "}
                      {CAROUSEL_THEMES[proj.themeId]?.name || proj.themeId}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProject(proj.id)}
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300"
                    title="Delete project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SIDE-BY-SIDE SPLIT WORKSPACE (Works on Tablets, Laptops & Desktops!) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE (STICKY): Live Slide Preview + Compact Slide Strip */}
        <div className="md:col-span-6 lg:col-span-5 md:sticky md:top-4 space-y-3">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
                  Slide {activeIndex + 1} / {slides.length}
                </span>
                <span className="text-[11px] text-zinc-400 capitalize">
                  {activeSlide?.type}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  disabled={activeIndex === 0}
                  className="rounded-lg border border-zinc-700 bg-zinc-950 p-1 text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                  title="Previous slide"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((i) => Math.min(slides.length - 1, i + 1))
                  }
                  disabled={activeIndex === slides.length - 1}
                  className="rounded-lg border border-zinc-700 bg-zinc-950 p-1 text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                  title="Next slide"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCurrent}
                  disabled={Boolean(exporting)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
                  title="Download this slide as 1080px PNG"
                >
                  <Download className="h-3 w-3" />
                  PNG
                </button>
              </div>
            </div>

            {/* Live WYSIWYG Slide Preview */}
            {activeSlide && (
              <div
                className={`relative w-full overflow-hidden rounded-2xl shadow-2xl border transition-all flex flex-col justify-between p-5 ${previewAspectClass} ${previewFontClass}`}
                style={{
                  background: `linear-gradient(135deg, ${theme.bgFrom}, ${theme.bgTo})`,
                  borderColor: theme.surfaceBorder,
                  color: theme.textPrimary,
                }}
              >
                <div
                  className="pointer-events-none absolute -top-14 -right-14 h-40 w-40 rounded-full blur-3xl"
                  style={{ background: theme.glowColor }}
                />

                {/* Top Bar */}
                <div className="relative z-10 flex items-center justify-between text-[10px]">
                  <span className="font-bold tracking-tight">
                    {brandKit.brandName || "FlowCrisp"}
                  </span>
                  {brandKit.showSlideNumbers && (
                    <span
                      className="rounded-full px-2 py-0.5 font-bold"
                      style={{
                        background: theme.pillBg,
                        color: theme.pillText,
                        border: `1px solid ${theme.surfaceBorder}`,
                      }}
                    >
                      {String(activeIndex + 1).padStart(2, "0")} /{" "}
                      {String(slides.length).padStart(2, "0")}
                    </span>
                  )}
                </div>

                {/* Body Content */}
                {activeSlide.type === "cta" ? (
                  <div
                    className="relative z-10 my-auto rounded-2xl p-4 text-center space-y-2.5"
                    style={{
                      background: theme.surfaceBg,
                      border: `1px solid ${theme.surfaceBorder}`,
                    }}
                  >
                    {activeSlide.eyebrow && (
                      <p
                        className="text-[9px] font-extrabold uppercase tracking-widest"
                        style={{ color: effectiveAccent }}
                      >
                        {activeSlide.eyebrow}
                      </p>
                    )}
                    <h3 className="text-lg font-extrabold leading-tight">
                      {activeSlide.headline}
                    </h3>
                    <p
                      className="text-[11px] leading-relaxed"
                      style={{ color: theme.textSecondary }}
                    >
                      {activeSlide.body}
                    </p>
                    <div className="pt-1.5">
                      <span
                        className="inline-block rounded-full px-4 py-1.5 text-[11px] font-extrabold"
                        style={{
                          background: effectiveAccent,
                          color: theme.accentText,
                        }}
                      >
                        {activeSlide.ctaLabel ||
                          `Follow ${brandKit.brandHandle || "@flowcrisp"}`}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="relative z-10 my-auto space-y-2.5">
                    {activeSlide.eyebrow && (
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider"
                        style={{
                          background: theme.pillBg,
                          color: theme.pillText,
                        }}
                      >
                        {activeSlide.eyebrow}
                      </span>
                    )}

                    {activeSlide.type === "stat" && activeSlide.highlight && (
                      <p
                        className="text-2xl font-black leading-none tracking-tight"
                        style={{ color: effectiveAccent }}
                      >
                        {activeSlide.highlight}
                      </p>
                    )}

                    <h3
                      className={`font-extrabold leading-tight ${
                        activeSlide.type === "cover" ? "text-xl" : "text-lg"
                      }`}
                    >
                      {activeSlide.headline}
                    </h3>

                    <div
                      className="h-1 w-10 rounded-full"
                      style={{ background: effectiveAccent }}
                    />

                    {activeSlide.body && (
                      <p
                        className="text-[11px] leading-relaxed"
                        style={{ color: theme.textSecondary }}
                      >
                        {activeSlide.body}
                      </p>
                    )}

                    {activeSlide.type !== "stat" && activeSlide.highlight && (
                      <div
                        className="mt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-[10px] font-bold"
                        style={{
                          background: theme.surfaceBg,
                          border: `1px solid ${theme.surfaceBorder}`,
                        }}
                      >
                        <span
                          className="h-5 w-1 shrink-0 rounded-full"
                          style={{ background: effectiveAccent }}
                        />
                        <span>{activeSlide.highlight}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer Bar */}
                <div className="relative z-10 flex items-center justify-between text-[9px] pt-2">
                  <span style={{ color: theme.textSecondary }}>
                    {brandKit.brandHandle || "@flowcrisp"}
                  </span>

                  <div className="flex items-center gap-1">
                    {slides.map((s, idx) => (
                      <span
                        key={s.id}
                        className="rounded-full transition-all"
                        style={{
                          width: idx === activeIndex ? 9 : 4,
                          height: 4,
                          background:
                            idx === activeIndex
                              ? effectiveAccent
                              : theme.isDark
                              ? "rgba(255,255,255,0.25)"
                              : "rgba(15,23,42,0.2)",
                        }}
                      />
                    ))}
                  </div>

                  <span
                    className="font-extrabold"
                    style={{ color: effectiveAccent }}
                  >
                    {brandKit.showSwipeIndicator && activeIndex < slides.length - 1
                      ? "SWIPE →"
                      : ""}
                  </span>
                </div>
              </div>
            )}

            {/* Compact Slide Filmstrip Directly Under Preview */}
            <div className="w-full mt-3 pt-3 border-t border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-400">
                  Slides ({slides.length}) — tap to edit
                </span>
                <button
                  type="button"
                  onClick={addSlide}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  <Plus className="h-3 w-3" /> Add
                </button>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {slides.map((s, idx) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      setActiveIndex(idx);
                      setInspectorTab("edit");
                    }}
                    className={`w-24 shrink-0 cursor-pointer rounded-xl border p-2 transition ${
                      idx === activeIndex
                        ? "border-indigo-500 bg-indigo-500/15"
                        : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] mb-1">
                      <span className="font-bold text-indigo-300">#{idx + 1}</span>
                      <span className="uppercase text-[9px] text-zinc-500">{s.type}</span>
                    </div>
                    <p className="line-clamp-2 text-[10px] font-medium text-zinc-200 min-h-[1.75rem]">
                      {s.headline || "Untitled"}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between border-t border-zinc-800 pt-1">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveSlide(idx, -1);
                          }}
                          disabled={idx === 0}
                          className="rounded p-0.5 text-zinc-400 hover:text-white disabled:opacity-30"
                        >
                          <ChevronLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveSlide(idx, 1);
                          }}
                          disabled={idx === slides.length - 1}
                          className="rounded p-0.5 text-zinc-400 hover:text-white disabled:opacity-30"
                        >
                          <ChevronRight className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateSlide(idx);
                          }}
                          className="rounded p-0.5 text-zinc-400 hover:text-indigo-300"
                          title="Duplicate"
                        >
                          <Copy className="h-2.5 w-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSlide(idx);
                          }}
                          className="rounded p-0.5 text-zinc-400 hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Clean 3-Tab Inspector (Zero Scrolling Up & Down!) */}
        <div className="md:col-span-6 lg:col-span-7 space-y-4">
          {/* Inspector Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-1.5">
            {[
              {
                id: "edit" as const,
                label: `Edit Slide #${activeIndex + 1}`,
                icon: <Pencil className="h-3.5 w-3.5" />,
              },
              {
                id: "design" as const,
                label: "Design & Brand",
                icon: <Palette className="h-3.5 w-3.5" />,
              },
              {
                id: "ai" as const,
                label: "AI Generate & Caption",
                icon: <Wand2 className="h-3.5 w-3.5" />,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setInspectorTab(t.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  inspectorTab === t.id
                    ? "bg-indigo-600 text-white shadow"
                    : "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-100"
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: EDIT ACTIVE SLIDE */}
          {inspectorTab === "edit" && activeSlide && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Editing Slide #{activeIndex + 1} of {slides.length}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Changes reflect live on the left preview as you type.
                  </p>
                </div>
                <select
                  value={activeSlide.type}
                  onChange={(e) =>
                    updateSlide(activeIndex, {
                      type: e.target.value as CarouselSlideType,
                    })
                  }
                  className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200"
                >
                  <option value="cover">Cover / Hook Layout</option>
                  <option value="content">Content Slide Layout</option>
                  <option value="stat">Big Stat / Metric Layout</option>
                  <option value="cta">CTA / Outro Layout</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Eyebrow / Step Badge
                </label>
                <input
                  type="text"
                  value={activeSlide.eyebrow}
                  onChange={(e) =>
                    updateSlide(activeIndex, { eyebrow: e.target.value })
                  }
                  placeholder="e.g. 01 • THE CORE SHIFT"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Headline
                </label>
                <textarea
                  rows={2}
                  value={activeSlide.headline}
                  onChange={(e) =>
                    updateSlide(activeIndex, { headline: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Body Copy
                </label>
                <textarea
                  rows={3}
                  value={activeSlide.body}
                  onChange={(e) =>
                    updateSlide(activeIndex, { body: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                  {activeSlide.type === "stat"
                    ? "Big Stat / Metric"
                    : "Highlight Callout / Takeaway"}
                </label>
                <input
                  type="text"
                  value={activeSlide.highlight}
                  onChange={(e) =>
                    updateSlide(activeIndex, { highlight: e.target.value })
                  }
                  placeholder={
                    activeSlide.type === "stat"
                      ? "e.g. 3× Higher Retention"
                      : "Key takeaway shown in the bottom card"
                  }
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {activeSlide.type === "cta" && (
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                    CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={activeSlide.ctaLabel || ""}
                    onChange={(e) =>
                      updateSlide(activeIndex, { ctaLabel: e.target.value })
                    }
                    placeholder={`Follow ${brandKit.brandHandle}`}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              {/* Quick Prev / Next Slide footer inside editor */}
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  disabled={activeIndex === 0}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev Slide
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((i) => Math.min(slides.length - 1, i + 1))
                  }
                  disabled={activeIndex === slides.length - 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                >
                  Next Slide <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: DESIGN & BRAND KIT */}
          {inspectorTab === "design" && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-5">
              <div>
                <h3 className="text-sm font-bold text-white mb-2.5">
                  Visual Theme (6 Presets)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {THEME_LIST.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeId(t.id)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        themeId === t.id
                          ? "border-indigo-500 bg-indigo-500/15"
                          : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                      }`}
                    >
                      <span
                        className="h-7 w-7 shrink-0 rounded-lg border border-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${t.bgFrom}, ${t.bgTo})`,
                          boxShadow: `inset 0 0 0 2px ${t.accent}`,
                        }}
                      />
                      <span className="truncate text-xs font-medium text-zinc-200">
                        {t.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2">
                  Canvas Aspect Ratio
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(ASPECT_SPECS) as CarouselAspect[]).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setAspectRatio(ar)}
                      className={`rounded-xl border px-3 py-2 text-center transition ${
                        aspectRatio === ar
                          ? "border-indigo-500 bg-indigo-500/20 text-indigo-200"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      <p className="text-xs font-bold">{ar}</p>
                      <p className="text-[10px] opacity-75">
                        {ASPECT_SPECS[ar].label.split(" ")[1]}
                      </p>
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Export resolution: {ASPECT_SPECS[aspectRatio].sublabel}
                </p>
              </div>

              <div className="border-t border-zinc-800 pt-4 space-y-3">
                <h3 className="text-sm font-bold text-white">Brand Kit</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Brand Name (Header)
                    </label>
                    <input
                      type="text"
                      value={brandKit.brandName}
                      onChange={(e) =>
                        setBrandKit((b) => ({ ...b, brandName: e.target.value }))
                      }
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Social Handle (Footer &amp; CTA)
                    </label>
                    <input
                      type="text"
                      value={brandKit.brandHandle}
                      onChange={(e) =>
                        setBrandKit((b) => ({ ...b, brandHandle: e.target.value }))
                      }
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Typography
                    </label>
                    <select
                      value={brandKit.fontStyle}
                      onChange={(e) =>
                        setBrandKit((b) => ({
                          ...b,
                          fontStyle: e.target.value as CarouselFontStyle,
                        }))
                      }
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="sans">Modern Sans</option>
                      <option value="serif">Editorial Serif</option>
                      <option value="display">Bold Display</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Custom Accent Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={effectiveAccent}
                        onChange={(e) =>
                          setBrandKit((b) => ({ ...b, accentOverride: e.target.value }))
                        }
                        className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-700 bg-zinc-950"
                      />
                      {brandKit.accentOverride && (
                        <button
                          type="button"
                          onClick={() =>
                            setBrandKit((b) => ({ ...b, accentOverride: "" }))
                          }
                          className="text-xs text-zinc-400 hover:text-white"
                        >
                          Reset to theme
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-zinc-300">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={brandKit.showSlideNumbers}
                      onChange={(e) =>
                        setBrandKit((b) => ({
                          ...b,
                          showSlideNumbers: e.target.checked,
                        }))
                      }
                      className="rounded border-zinc-700"
                    />
                    Show Slide Numbers (01 / 06)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={brandKit.showSwipeIndicator}
                      onChange={(e) =>
                        setBrandKit((b) => ({
                          ...b,
                          showSwipeIndicator: e.target.checked,
                        }))
                      }
                      className="rounded border-zinc-700"
                    />
                    Show SWIPE → Indicator
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: AI GENERATOR + CAPTION */}
          {inspectorTab === "ai" && (
            <div className="space-y-4">
              <form
                onSubmit={handleGenerate}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <Wand2 className="h-4 w-4 text-indigo-400" />
                  <h3 className="text-sm font-bold text-white">
                    Generate New Carousel
                  </h3>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                    Project Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                    Topic or Prompt
                  </label>
                  <textarea
                    rows={3}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., 7 hooks that double Instagram carousel saves..."
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400 mb-1">
                    <PlayCircle className="h-3.5 w-3.5 text-red-400" />
                    Or Repurpose a YouTube URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      Slides ({slideCount})
                    </label>
                    <select
                      value={slideCount}
                      onChange={(e) => setSlideCount(Number(e.target.value))}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
                    >
                      {[4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} Slides
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      Style / Tone
                    </label>
                    <select
                      value={tone}
                      onChange={(e) => setTone(e.target.value as CarouselTone)}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="educational">Educational</option>
                      <option value="viral_hook">Viral Hook</option>
                      <option value="storytelling">Storytelling</option>
                      <option value="data_listicle">Data / Listicle</option>
                      <option value="contrarian">Contrarian</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={generating}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {generating ? "Generating Slides..." : "Generate Carousel Slides"}
                </button>
              </form>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    Post Caption &amp; Hashtags
                  </h3>
                  <span className="text-[11px] text-zinc-500">
                    {caption.length} chars
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Auto-filled when you click &ldquo;Send to FlowCrisp Social&rdquo;.
                </p>
                <textarea
                  rows={5}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
