import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import {
  generateStructuredCarousel,
  type CarouselSlide,
  type CarouselSlideType,
  type CarouselTone,
} from "@/lib/carousel";

async function fetchYoutubeOembed(url: string): Promise<{ title: string; author: string } | null> {
  try {
    const clean = url.trim();
    if (!clean.includes("youtube.com") && !clean.includes("youtu.be")) {
      return null;
    }
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(clean)}&format=json`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string };
    if (!data.title) return null;
    return {
      title: String(data.title),
      author: data.author_name ? String(data.author_name) : "",
    };
  } catch {
    return null;
  }
}

function normalizeAiSlides(rawSlides: unknown[]): CarouselSlide[] {
  const validTypes = new Set<CarouselSlideType>(["cover", "content", "stat", "cta"]);
  return rawSlides
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .slice(0, 10)
    .map((item, idx) => {
      const t = String(item.type || (idx === 0 ? "cover" : "content")) as CarouselSlideType;
      return {
        id: `slide_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        type: validTypes.has(t) ? t : idx === 0 ? "cover" : "content",
        eyebrow: String(item.eyebrow || `SLIDE ${idx + 1}`).slice(0, 60),
        headline: String(item.headline || "Key Insight").slice(0, 120),
        body: String(item.body || "").slice(0, 320),
        highlight: String(item.highlight || "").slice(0, 100),
        ctaLabel: item.ctaLabel ? String(item.ctaLabel).slice(0, 40) : undefined,
      };
    });
}

async function tryGenerateWithOpenAI(params: {
  topic: string;
  slideCount: number;
  tone: CarouselTone;
  brandHandle: string;
}): Promise<{ title: string; slides: CarouselSlide[]; caption: string } | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const prompt = `Create a high-converting Instagram/LinkedIn carousel about: "${params.topic}".
Tone: ${params.tone}. Total slides: ${params.slideCount}. Brand handle: ${params.brandHandle}.
Return ONLY valid JSON with shape:
{
  "title": "short project title",
  "caption": "engaging social media caption with 5 relevant hashtags",
  "slides": [
    {
      "type": "cover" | "content" | "stat" | "cta",
      "eyebrow": "short uppercase label (2-4 words)",
      "headline": "punchy headline (5-11 words)",
      "body": "clear concise body text (18-35 words)",
      "highlight": "short stat, quote, or takeaway (3-8 words)",
      "ctaLabel": "only for cta slide, e.g. Follow ${params.brandHandle}"
    }
  ]
}
Slide 1 MUST be type "cover", last slide MUST be type "cta", include at least one "stat" slide.`;

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are an expert social media strategist who writes crisp, punchy, high-retention carousel slides. Always return valid JSON.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content) as {
      title?: string;
      caption?: string;
      slides?: unknown[];
    };
    if (!Array.isArray(parsed.slides) || parsed.slides.length < 3) return null;

    return {
      title: String(parsed.title || params.topic).slice(0, 120),
      slides: normalizeAiSlides(parsed.slides),
      caption: String(parsed.caption || ""),
    };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      topic?: string;
      youtubeUrl?: string;
      slideCount?: number;
      tone?: CarouselTone;
      brandHandle?: string;
    };

    const rawTopic = (body.topic || "").trim();
    const youtubeUrl = (body.youtubeUrl || "").trim();
    const slideCount = Math.max(4, Math.min(10, Number(body.slideCount) || 6));
    const tone: CarouselTone = body.tone || "educational";
    const brandHandle = (body.brandHandle || "@flowcrisp").trim() || "@flowcrisp";

    let effectiveTopic = rawTopic;
    let sourceLabel = "";

    if (youtubeUrl) {
      const ytMeta = await fetchYoutubeOembed(youtubeUrl);
      if (ytMeta?.title) {
        effectiveTopic = rawTopic ? `${ytMeta.title} — ${rawTopic}` : ytMeta.title;
        sourceLabel = ytMeta.author ? `YouTube • ${ytMeta.author}` : "YouTube";
      } else if (!effectiveTopic) {
        effectiveTopic = "Key Takeaways from This YouTube Video";
        sourceLabel = "YouTube";
      }
    }

    if (!effectiveTopic) {
      return NextResponse.json(
        { error: "Please enter a topic, prompt, or YouTube video URL." },
        { status: 400 }
      );
    }

    const aiResult = await tryGenerateWithOpenAI({
      topic: effectiveTopic,
      slideCount,
      tone,
      brandHandle,
    });

    if (aiResult) {
      return NextResponse.json({
        ...aiResult,
        topic: effectiveTopic,
        sourceLabel,
        engine: "ai",
      });
    }

    const structured = generateStructuredCarousel({
      topic: effectiveTopic,
      slideCount,
      tone,
      brandHandle,
      sourceLabel,
    });

    return NextResponse.json({
      ...structured,
      topic: effectiveTopic,
      sourceLabel,
      engine: "smart-studio",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate carousel" },
      { status: 500 }
    );
  }
}
