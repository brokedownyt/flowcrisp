"use client";

import React, { useEffect, useState } from "react";
import { CalendarClock, Check, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { uploadMediaFile } from "@/lib/clientUpload";

export interface EditablePost {
  id: string;
  accountId: string;
  accountFullname: string;
  platform: "instagram" | "facebook" | "youtube";
  status: "pending_approval" | "scheduled" | "publishing" | "published" | "failed";
  text: string;
  mediaUrls: string[];
  target?: {
    title?: string;
    privacyStatus?: "public" | "unlisted" | "private";
    tags?: string[];
    categoryId?: string;
    thumbnailUrl?: string;
    isMadeForKids?: boolean;
    mediaType?: "post" | "reel" | "story";
    shareToFeed?: boolean;
    altText?: string;
    link?: string;
    [key: string]: unknown;
  };
  scheduledTime: string | null;
}

export interface EditableAccount {
  id: string;
  platform: "instagram" | "facebook" | "youtube";
  username: string;
  fullname: string;
}

const YT_CATEGORIES: Array<[string, string]> = [
  ["1", "Film & Animation"],
  ["2", "Autos & Vehicles"],
  ["10", "Music"],
  ["15", "Pets & Animals"],
  ["17", "Sports"],
  ["19", "Travel & Events"],
  ["20", "Gaming"],
  ["22", "People & Blogs"],
  ["23", "Comedy"],
  ["24", "Entertainment"],
  ["25", "News & Politics"],
  ["26", "Howto & Style"],
  ["27", "Education"],
  ["28", "Science & Technology"],
];

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function EditPostModal({
  posts,
  accounts,
  initialPostId,
  onClose,
  onSaved,
}: {
  posts: EditablePost[];
  accounts: EditableAccount[];
  initialPostId: string;
  onClose: () => void;
  onSaved: (message: string) => Promise<void> | void;
}) {
  const editablePosts = posts.filter(
    (p) => p.status !== "published" && p.status !== "publishing"
  );
  const [activeId, setActiveId] = useState<string>(
    editablePosts.find((p) => p.id === initialPostId)?.id ||
      editablePosts[0]?.id ||
      initialPostId
  );

  const activePost =
    editablePosts.find((p) => p.id === activeId) || editablePosts[0];

  const [accountId, setAccountId] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [syncScheduleToGroup, setSyncScheduleToGroup] = useState(
    editablePosts.length > 1
  );
  const [text, setText] = useState("");
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [newMediaUrl, setNewMediaUrl] = useState("");

  // Platform target fields
  const [title, setTitle] = useState("");
  const [privacyStatus, setPrivacyStatus] = useState<
    "public" | "unlisted" | "private"
  >("public");
  const [categoryId, setCategoryId] = useState("22");
  const [tagsText, setTagsText] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [isMadeForKids, setIsMadeForKids] = useState(false);

  const [mediaType, setMediaType] = useState<"post" | "reel" | "story">("reel");
  const [shareToFeed, setShareToFeed] = useState(true);
  const [altText, setAltText] = useState("");
  const [link, setLink] = useState("");

  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadProgressLabel, setUploadProgressLabel] = useState("");
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activePost) return;
    const t = activePost.target || {};
    setAccountId(activePost.accountId);
    setScheduledTime(toLocalDateTimeInput(activePost.scheduledTime));
    setText(activePost.text || "");
    setMediaUrls(Array.isArray(activePost.mediaUrls) ? [...activePost.mediaUrls] : []);
    setTitle(t.title ? String(t.title) : "");
    setPrivacyStatus(
      t.privacyStatus === "unlisted" || t.privacyStatus === "private"
        ? t.privacyStatus
        : "public"
    );
    setCategoryId(t.categoryId ? String(t.categoryId) : "22");
    setTagsText(Array.isArray(t.tags) ? t.tags.join(", ") : "");
    setThumbnailUrl(t.thumbnailUrl ? String(t.thumbnailUrl) : "");
    setIsMadeForKids(Boolean(t.isMadeForKids));
    setMediaType(
      t.mediaType === "post" || t.mediaType === "story" ? t.mediaType : "reel"
    );
    setShareToFeed(t.shareToFeed !== false);
    setAltText(t.altText ? String(t.altText) : "");
    setLink(t.link ? String(t.link) : "");
    setError(null);
  }, [activePost]);

  if (!activePost) return null;

  const platformAccounts = accounts.filter(
    (a) => a.platform === activePost.platform
  );

  const handleUploadFile = async (
    file: File,
    kind: "media" | "thumbnail"
  ) => {
    if (kind === "media") {
      setUploadingMedia(true);
      setUploadProgressLabel("Starting upload...");
    } else {
      setUploadingThumb(true);
    }
    setError(null);
    try {
      const data = await uploadMediaFile(
        file,
        kind === "media"
          ? (_pct, label) => setUploadProgressLabel(`Uploading ${label}`)
          : undefined
      );
      if (kind === "media") {
        setMediaUrls((prev) =>
          activePost.platform === "youtube" ? [data.url] : [...prev, data.url]
        );
      } else {
        setThumbnailUrl(data.url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      if (kind === "media") {
        setUploadingMedia(false);
        setUploadProgressLabel("");
      } else {
        setUploadingThumb(false);
      }
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const isoSchedule = scheduledTime
        ? new Date(scheduledTime).toISOString()
        : null;

      const parsedTags = tagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const target: Record<string, unknown> = {};
      if (activePost.platform === "youtube") {
        target.title = title.trim();
        target.privacyStatus = privacyStatus;
        target.categoryId = categoryId;
        target.tags = parsedTags;
        target.thumbnailUrl = thumbnailUrl.trim();
        target.isMadeForKids = isMadeForKids;
      } else if (activePost.platform === "instagram") {
        target.mediaType = mediaType;
        target.shareToFeed = shareToFeed;
        target.altText = altText.trim();
      } else if (activePost.platform === "facebook") {
        target.title = title.trim();
        target.link = link.trim();
      }

      const syncScheduleIds =
        syncScheduleToGroup && editablePosts.length > 1
          ? editablePosts.map((p) => p.id).filter((id) => id !== activePost.id)
          : undefined;

      const res = await fetch("/api/dashboard/posts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activePost.id,
          action: "edit",
          accountId,
          text,
          mediaUrls,
          target,
          scheduledTime: isoSchedule,
          syncScheduleIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update post.");
      }

      await onSaved(
        syncScheduleIds && syncScheduleIds.length > 0
          ? `Updated ${activePost.platform} post & synced schedule across all ${editablePosts.length} platforms!`
          : `Updated ${activePost.platform} post!`
      );
      if (editablePosts.length <= 1) {
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-800 bg-zinc-950/95 backdrop-blur px-5 py-4">
          <div>
            <h3 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-indigo-400" />
              Complete Post Editor
            </h3>
            <p className="text-xs text-zinc-400">
              Edit schedule, account, media, caption, title, tags, thumbnail &amp; platform settings.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Multi-Platform Switcher Tabs (when grouped) */}
        {editablePosts.length > 1 && (
          <div className="border-b border-zinc-800 bg-zinc-900/50 px-5 py-3 flex flex-wrap items-center gap-2">
            <span className="text-2xs font-semibold uppercase tracking-wider text-zinc-400 mr-1">
              Platform:
            </span>
            {editablePosts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveId(p.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  activeId === p.id
                    ? "bg-indigo-600 text-white"
                    : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-zinc-100"
                }`}
              >
                {p.platform} • {p.accountFullname}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="p-5 space-y-5">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* Account + Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Target Account ({activePost.platform})
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
              >
                {platformAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.fullname} ({acc.username})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Schedule Date &amp; Time (Local)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="datetime-local"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                />
                {scheduledTime && (
                  <button
                    type="button"
                    onClick={() => setScheduledTime("")}
                    className="shrink-0 rounded-lg border border-zinc-800 px-2.5 py-2 text-xs text-zinc-400 hover:text-zinc-100"
                  >
                    Clear
                  </button>
                )}
              </div>
              {editablePosts.length > 1 && (
                <label className="mt-2 inline-flex items-center gap-2 text-2xs text-zinc-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncScheduleToGroup}
                    onChange={(e) => setSyncScheduleToGroup(e.target.checked)}
                    className="rounded border-zinc-700"
                  />
                  Apply this schedule time to all {editablePosts.length} platforms
                </label>
              )}
            </div>
          </div>

          {/* Video Title (YouTube / Facebook) */}
          {(activePost.platform === "youtube" ||
            activePost.platform === "facebook") && (
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                {activePost.platform === "youtube"
                  ? "YouTube Video Title"
                  : "Facebook Video Title"}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter video title..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm text-zinc-100"
              />
            </div>
          )}

          {/* Caption / Description */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              {activePost.platform === "youtube"
                ? "YouTube Description"
                : "Post Caption"}
            </label>
            <textarea
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write caption or description..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100"
            />
          </div>

          {/* Media URLs & Upload */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-zinc-300">
                Media Files ({mediaUrls.length})
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/25 transition">
                {uploadingMedia ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {uploadingMedia
                  ? uploadProgressLabel || "Uploading..."
                  : activePost.platform === "youtube"
                  ? "Replace Video (up to 5 GB)"
                  : "Upload Media"}
                <input
                  type="file"
                  accept="video/*,image/*"
                  className="hidden"
                  disabled={uploadingMedia}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadFile(f, "media");
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            {mediaUrls.length > 0 && (
              <div className="space-y-1.5">
                {mediaUrls.map((u, idx) => (
                  <div
                    key={`${u}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs"
                  >
                    <a
                      href={u}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate text-indigo-300 hover:underline"
                    >
                      {u}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setMediaUrls((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="shrink-0 text-zinc-400 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="url"
                value={newMediaUrl}
                onChange={(e) => setNewMediaUrl(e.target.value)}
                placeholder="Or paste public image/video URL..."
                className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = newMediaUrl.trim();
                  if (!clean) return;
                  setMediaUrls((prev) =>
                    activePost.platform === "youtube" ? [clean] : [...prev, clean]
                  );
                  setNewMediaUrl("");
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-850 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-700"
              >
                Add URL
              </button>
            </div>
          </div>

          {/* YouTube Complete Settings */}
          {activePost.platform === "youtube" && (
            <div className="rounded-xl border border-red-500/25 bg-red-500/[0.04] p-4 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-red-300">
                YouTube Settings
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-2xs font-semibold text-zinc-400 mb-1">
                    Privacy Status
                  </label>
                  <select
                    value={privacyStatus}
                    onChange={(e) =>
                      setPrivacyStatus(
                        e.target.value as "public" | "unlisted" | "private"
                      )
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                  >
                    <option value="public">Public</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="private">Private</option>
                  </select>
                </div>

                <div>
                  <label className="block text-2xs font-semibold text-zinc-400 mb-1">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                  >
                    {YT_CATEGORIES.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name} ({id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-2xs font-semibold text-zinc-400 mb-1">
                    Made for Kids (COPPA)
                  </label>
                  <select
                    value={isMadeForKids ? "yes" : "no"}
                    onChange={(e) => setIsMadeForKids(e.target.value === "yes")}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                  >
                    <option value="no">No — Not made for kids</option>
                    <option value="yes">Yes — Made for kids</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-2xs font-semibold text-zinc-400 mb-1">
                  SEO Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="tag1, tag2, tag3..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-2xs font-semibold text-zinc-400">
                    Custom Thumbnail URL
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-850 px-2.5 py-1 text-2xs font-medium text-zinc-200 hover:bg-zinc-700">
                    {uploadingThumb ? (
                      <RefreshCw className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    {uploadingThumb ? "Uploading..." : "Upload Thumbnail"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingThumb}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadFile(f, "thumbnail");
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://flowcrisp.com/api/media/file/..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                />
                {thumbnailUrl && (
                  <img
                    src={thumbnailUrl}
                    alt="Thumbnail preview"
                    className="h-24 rounded-lg border border-zinc-800 object-cover"
                  />
                )}
              </div>
            </div>
          )}

          {/* Instagram Complete Settings */}
          {activePost.platform === "instagram" && (
            <div className="rounded-xl border border-pink-500/25 bg-pink-500/[0.04] p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-pink-300">
                Instagram Settings
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-2xs font-semibold text-zinc-400 mb-1">
                    Format
                  </label>
                  <select
                    value={mediaType}
                    onChange={(e) =>
                      setMediaType(e.target.value as "post" | "reel" | "story")
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                  >
                    <option value="reel">Reel</option>
                    <option value="post">Feed Post / Carousel</option>
                    <option value="story">Story</option>
                  </select>
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={shareToFeed}
                      onChange={(e) => setShareToFeed(e.target.checked)}
                    />
                    Share Reel to Main Profile Grid
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-2xs font-semibold text-zinc-400 mb-1">
                  Alt Text (Accessibility)
                </label>
                <input
                  type="text"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Describe image for screen readers..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                />
              </div>
            </div>
          )}

          {/* Facebook Complete Settings */}
          {activePost.platform === "facebook" && (
            <div className="rounded-xl border border-blue-500/25 bg-blue-500/[0.04] p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-300">
                Facebook Page Settings
              </p>
              <div>
                <label className="block text-2xs font-semibold text-zinc-400 mb-1">
                  Link Attachment URL (optional — for text posts)
                </label>
                <input
                  type="url"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 flex items-center justify-end gap-2.5 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-800 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-zinc-100"
          >
            Close
          </button>
          <button
            type="button"
            disabled={saving || uploadingMedia || uploadingThumb}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-5 py-2 text-xs font-bold text-white transition"
          >
            {saving ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            {saving ? "Saving..." : `Save ${activePost.platform} Changes`}
          </button>
        </div>
      </div>
    </div>
  );
}
