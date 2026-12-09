export type CarouselSlideType = "cover" | "content" | "stat" | "cta";

export interface CarouselSlide {
  id: string;
  type: CarouselSlideType;
  eyebrow: string;
  headline: string;
  body: string;
  highlight: string;
  ctaLabel?: string;
}

export type CarouselThemeId =
  | "midnight_indigo"
  | "editorial_cream"
  | "neon_cyber"
  | "warm_sunset"
  | "clean_slate"
  | "royal_gold";

export type CarouselAspect = "4:5" | "1:1" | "9:16";

export type CarouselFontStyle = "sans" | "serif" | "display";

export type CarouselTone =
  | "educational"
  | "viral_hook"
  | "storytelling"
  | "data_listicle"
  | "contrarian";

export interface CarouselBrandKit {
  brandName: string;
  brandHandle: string;
  accentOverride: string;
  showSlideNumbers: boolean;
  showSwipeIndicator: boolean;
  fontStyle: CarouselFontStyle;
}

export interface CarouselProject {
  id: string;
  title: string;
  topic: string;
  themeId: CarouselThemeId;
  aspectRatio: CarouselAspect;
  brandKit: CarouselBrandKit;
  slides: CarouselSlide[];
  caption: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CarouselTheme {
  id: CarouselThemeId;
  name: string;
  bgFrom: string;
  bgTo: string;
  glowColor: string;
  surfaceBg: string;
  surfaceBorder: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentText: string;
  pillBg: string;
  pillText: string;
  isDark: boolean;
}

export const CAROUSEL_THEMES: Record<CarouselThemeId, CarouselTheme> = {
  midnight_indigo: {
    id: "midnight_indigo",
    name: "Midnight Indigo",
    bgFrom: "#09090b",
    bgTo: "#1e1b4b",
    glowColor: "rgba(99, 102, 241, 0.28)",
    surfaceBg: "rgba(24, 24, 37, 0.78)",
    surfaceBorder: "rgba(129, 140, 248, 0.28)",
    textPrimary: "#ffffff",
    textSecondary: "#c7d2fe",
    accent: "#6366f1",
    accentText: "#ffffff",
    pillBg: "rgba(99, 102, 241, 0.2)",
    pillText: "#a5b4fc",
    isDark: true,
  },
  editorial_cream: {
    id: "editorial_cream",
    name: "Editorial Cream",
    bgFrom: "#faf6ee",
    bgTo: "#efe6d5",
    glowColor: "rgba(180, 83, 9, 0.12)",
    surfaceBg: "rgba(255, 255, 255, 0.85)",
    surfaceBorder: "rgba(120, 113, 108, 0.22)",
    textPrimary: "#1c1917",
    textSecondary: "#57534e",
    accent: "#b45309",
    accentText: "#ffffff",
    pillBg: "rgba(180, 83, 9, 0.12)",
    pillText: "#92400e",
    isDark: false,
  },
  neon_cyber: {
    id: "neon_cyber",
    name: "Neon Cyber",
    bgFrom: "#030712",
    bgTo: "#042f2e",
    glowColor: "rgba(16, 185, 129, 0.28)",
    surfaceBg: "rgba(6, 20, 27, 0.82)",
    surfaceBorder: "rgba(52, 211, 153, 0.3)",
    textPrimary: "#f8fafc",
    textSecondary: "#a7f3d0",
    accent: "#10b981",
    accentText: "#022c22",
    pillBg: "rgba(16, 185, 129, 0.16)",
    pillText: "#34d399",
    isDark: true,
  },
  warm_sunset: {
    id: "warm_sunset",
    name: "Warm Sunset",
    bgFrom: "#1f0a1d",
    bgTo: "#4c1d24",
    glowColor: "rgba(251, 113, 133, 0.28)",
    surfaceBg: "rgba(38, 14, 28, 0.78)",
    surfaceBorder: "rgba(251, 146, 60, 0.32)",
    textPrimary: "#fff7ed",
    textSecondary: "#fed7aa",
    accent: "#f97316",
    accentText: "#ffffff",
    pillBg: "rgba(249, 115, 22, 0.22)",
    pillText: "#fdba74",
    isDark: true,
  },
  clean_slate: {
    id: "clean_slate",
    name: "Clean Slate",
    bgFrom: "#ffffff",
    bgTo: "#f1f5f9",
    glowColor: "rgba(37, 99, 235, 0.1)",
    surfaceBg: "rgba(255, 255, 255, 0.96)",
    surfaceBorder: "rgba(15, 23, 42, 0.12)",
    textPrimary: "#0f172a",
    textSecondary: "#475569",
    accent: "#2563eb",
    accentText: "#ffffff",
    pillBg: "rgba(37, 99, 235, 0.1)",
    pillText: "#1d4ed8",
    isDark: false,
  },
  royal_gold: {
    id: "royal_gold",
    name: "Royal Gold",
    bgFrom: "#0c0a09",
    bgTo: "#292012",
    glowColor: "rgba(234, 179, 8, 0.24)",
    surfaceBg: "rgba(28, 25, 23, 0.85)",
    surfaceBorder: "rgba(250, 204, 21, 0.3)",
    textPrimary: "#fefce8",
    textSecondary: "#e7e5e4",
    accent: "#eab308",
    accentText: "#1c1917",
    pillBg: "rgba(234, 179, 8, 0.18)",
    pillText: "#fde047",
    isDark: true,
  },
};

export const THEME_LIST: CarouselTheme[] = Object.values(CAROUSEL_THEMES);

export const ASPECT_SPECS: Record<
  CarouselAspect,
  { label: string; sublabel: string; width: number; height: number }
> = {
  "4:5": {
    label: "4:5 Portrait",
    sublabel: "Instagram Feed (1080×1350)",
    width: 1080,
    height: 1350,
  },
  "1:1": {
    label: "1:1 Square",
    sublabel: "Universal Feed (1080×1080)",
    width: 1080,
    height: 1080,
  },
  "9:16": {
    label: "9:16 Vertical",
    sublabel: "Stories & Shorts (1080×1920)",
    width: 1080,
    height: 1920,
  },
};

export const DEFAULT_BRAND_KIT: CarouselBrandKit = {
  brandName: "FlowCrisp",
  brandHandle: "@flowcrisp",
  accentOverride: "",
  showSlideNumbers: true,
  showSwipeIndicator: true,
  fontStyle: "sans",
};

function makeId(idx: number): string {
  return `slide_${Date.now().toString(36)}_${idx}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function cleanTopicTitle(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "How to Automate Content Creation with AI";
  return cleaned.length > 90 ? `${cleaned.slice(0, 87)}...` : cleaned;
}

function buildHashtags(topic: string): string {
  const words = topic
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !["that", "this", "with", "from", "your", "into", "what", "when", "have", "about", "they"].includes(w));
  const unique = Array.from(new Set(words)).slice(0, 4);
  const dynamicTags = unique.map((w) => `#${w}`);
  return Array.from(
    new Set([...dynamicTags, "#contentcreator", "#socialmediatips", "#growthstrategy", "#carousel"])
  ).join(" ");
}

export function generateStructuredCarousel(params: {
  topic: string;
  slideCount?: number;
  tone?: CarouselTone;
  brandHandle?: string;
  sourceLabel?: string;
}): { title: string; slides: CarouselSlide[]; caption: string } {
  const topic = cleanTopicTitle(params.topic);
  const count = Math.max(4, Math.min(10, Number(params.slideCount) || 6));
  const tone: CarouselTone = params.tone || "educational";
  const handle = (params.brandHandle || "@flowcrisp").trim() || "@flowcrisp";
  const bodySlidesCount = Math.max(2, count - 2);

  const hookPrefixes: Record<CarouselTone, { eyebrow: string; subtitle: string }> = {
    educational: {
      eyebrow: "STEP-BY-STEP PLAYBOOK",
      subtitle: "Save this breakdown so you can apply every step without guesswork.",
    },
    viral_hook: {
      eyebrow: "STOP SCROLLING",
      subtitle: "Most people get this completely backwards — here is what actually works.",
    },
    storytelling: {
      eyebrow: "BEHIND THE SCENES",
      subtitle: "The real lessons learned after testing this repeatedly in the wild.",
    },
    data_listicle: {
      eyebrow: `${bodySlidesCount} PROVEN INSIGHTS`,
      subtitle: "Backed by real creator workflows and repeatable execution habits.",
    },
    contrarian: {
      eyebrow: "UNPOPULAR OPINION",
      subtitle: "Why conventional advice slows you down — and the smarter alternative.",
    },
  };

  const coverMeta = hookPrefixes[tone];

  const coverSlide: CarouselSlide = {
    id: makeId(0),
    type: "cover",
    eyebrow: params.sourceLabel ? `${coverMeta.eyebrow} • VIDEO SUMMARY` : coverMeta.eyebrow,
    headline: topic,
    body: coverMeta.subtitle,
    highlight: `${count} Slides • 1-Min Read`,
  };

  const blueprintLibrary: Array<{
    type: CarouselSlideType;
    eyebrow: string;
    headline: string;
    body: string;
    highlight: string;
  }> = [
    {
      type: "content",
      eyebrow: "01 • THE CORE SHIFT",
      headline: "Focus on clarity before complexity",
      body: `When approaching "${topic}", the fastest wins come from removing friction and locking down one repeatable workflow first.`,
      highlight: "Clarity beats volume every single time.",
    },
    {
      type: "stat",
      eyebrow: "02 • THE REALITY CHECK",
      headline: "Consistency compounds faster than perfection",
      body: "Creators and teams who ship structured systems every week outperform sporadic bursts by a wide margin.",
      highlight: "3× Higher Retention",
    },
    {
      type: "content",
      eyebrow: "03 • THE FRAMEWORK",
      headline: "Hook → Proof → Actionable Takeaway",
      body: "Structure every piece so the reader immediately sees why it matters, gets one concrete example, and knows what to do next.",
      highlight: "Keep each idea to 1 clear thought.",
    },
    {
      type: "content",
      eyebrow: "04 • COMMON MISTAKE",
      headline: "Don't skip the distribution system",
      body: "Great ideas stay invisible without a reliable publishing rhythm across Instagram, Facebook, and YouTube.",
      highlight: "Create once → Repurpose everywhere.",
    },
    {
      type: "stat",
      eyebrow: "05 • TIME LEVERAGE",
      headline: "Batch & automate the repetitive 80%",
      body: "Template your visual style, captions, and scheduling slots so your creative energy goes into stronger hooks.",
      highlight: "10+ Hours Saved / Week",
    },
    {
      type: "content",
      eyebrow: "06 • QUICK EXECUTION",
      headline: "Audit what resonated & double down",
      body: "Review saves, shares, and watch retention weekly. Turn your top-performing angle into a 3-part follow-up series.",
      highlight: "Data removes guesswork.",
    },
    {
      type: "content",
      eyebrow: "07 • SCALE THE SYSTEM",
      headline: "Build reusable templates & checklists",
      body: "Document your winning structure once so every future post takes minutes instead of hours from scratch.",
      highlight: "Systems scale when willpower fades.",
    },
    {
      type: "content",
      eyebrow: "08 • NEXT 24 HOURS",
      headline: "Ship version one today",
      body: "Pick one angle from this breakdown, turn it into a live post, and let real audience feedback guide iteration two.",
      highlight: "Action creates momentum.",
    },
  ];

  const middleSlides: CarouselSlide[] = Array.from({ length: bodySlidesCount }).map(
    (_, idx) => {
      const tpl = blueprintLibrary[idx % blueprintLibrary.length];
      return {
        id: makeId(idx + 1),
        type: tpl.type,
        eyebrow: `${String(idx + 1).padStart(2, "0")} • ${tpl.eyebrow.replace(/^\d+\s*•\s*/, "")}`,
        headline: tpl.headline,
        body: tpl.body,
        highlight: tpl.highlight,
      };
    }
  );

  const ctaSlide: CarouselSlide = {
    id: makeId(count - 1),
    type: "cta",
    eyebrow: "SAVE & SHARE",
    headline: "Found this breakdown useful?",
    body: `Bookmark this carousel for later and follow ${handle} for more actionable playbooks every week.`,
    highlight: "Drop a comment with your biggest takeaway!",
    ctaLabel: `Follow ${handle}`,
  };

  const slides = [coverSlide, ...middleSlides, ctaSlide];
  const hashtags = buildHashtags(topic);

  const caption = `${topic}\n\nSwipe through all ${count} slides for the complete breakdown — save this post so you can revisit it anytime.\n\nWhich slide hit home the most? Let me know in the comments.\n\n${hashtags}`;

  return {
    title: topic,
    slides,
    caption,
  };
}

export const STARTER_CAROUSEL: CarouselProject = {
  id: "",
  title: "5 AI Workflows That Save Creators 10+ Hours Every Week",
  topic: "5 AI Workflows That Save Creators 10+ Hours Every Week",
  themeId: "midnight_indigo",
  aspectRatio: "4:5",
  brandKit: DEFAULT_BRAND_KIT,
  ...(() => {
    const gen = generateStructuredCarousel({
      topic: "5 AI Workflows That Save Creators 10+ Hours Every Week",
      slideCount: 6,
      tone: "educational",
      brandHandle: "@flowcrisp",
    });
    return { slides: gen.slides, caption: gen.caption };
  })(),
};
