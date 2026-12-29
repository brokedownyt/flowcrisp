import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { PageCam, type CamKey } from '../aifl/live/PageCam';
import { PaperTitleCard } from '../aifl/PaperTitleCard';
import { FlashCut } from '../aifl/FlashCut';
import { Caption } from '../aifl/Caption';
import { parseWords } from '../aifl/Main';
import layout from '../flowcrisp-layout.json';
import {
  LiveSceneAiTemplate,
  LiveSceneFlowBuilder,
  LiveSceneFunnelAndRetarget,
  LiveSceneHealth,
  LiveSceneMcpExec,
  LiveSceneTeamInbox,
} from './LiveWhatsAppScenes';

export const WA_PROMO_TOTAL = 2970; // 99.0s @ 30fps

export const WA_SHOTS = {
  s01_hook: { from: 0, duration: 215 },           // 0.00–7.17s  Problem Hook Card (20% markup)
  s02_landing: { from: 215, duration: 230 },      // 7.17–14.83s Live /whatsapp 2.5D Hero Flyover
  s03_health: { from: 445, duration: 295 },       // 14.83–24.67s LIVE Health Sync + Auto STOP Guard Click
  s04_card_tpl: { from: 740, duration: 65 },      // 24.67–26.83s Title Card: 5-Sec AI Templates
  s04_template: { from: 805, duration: 450 },     // 26.83–41.83s LIVE Typing -> Generate -> iPhone 16 Pro Bubble + Copy Code
  s05_funnel: { from: 1255, duration: 490 },      // 41.83–58.17s LIVE Counting 5-Stage Funnel -> Click Smart Retarget + Toast
  s07_flows: { from: 1745, duration: 330 },       // 58.17–69.17s LIVE Dragging Node -> Drawing Bezier Wires -> Signal Pulse
  s08_inbox: { from: 2075, duration: 335 },       // 69.17–80.33s LIVE AI Typing -> Human Takeover Click -> /pricing Send -> CRM Tag
  s09_mcp: { from: 2410, duration: 280 },         // 80.33–89.67s LIVE ⌘K Keycap -> Typing -> 3 MCP Tools Executing
  s10_outro: { from: 2690, duration: 280 },       // 89.67–99.00s Luxury Outro Lockup + 2s Hold
} as const;

const WA_VO_TRACKS = [
  { from: 8, duration: 202, src: 'audio/wa_vo/wa_01.wav' },
  { from: 222, duration: 215, src: 'audio/wa_vo/wa_02.wav' },
  { from: 452, duration: 282, src: 'audio/wa_vo/wa_03.wav' },
  { from: 748, duration: 502, src: 'audio/wa_vo/wa_04.wav' },
  { from: 1262, duration: 232, src: 'audio/wa_vo/wa_05.wav' },
  { from: 1506, duration: 234, src: 'audio/wa_vo/wa_06.wav' },
  { from: 1752, duration: 315, src: 'audio/wa_vo/wa_07.wav' },
  { from: 2082, duration: 320, src: 'audio/wa_vo/wa_08.wav' },
  { from: 2418, duration: 268, src: 'audio/wa_vo/wa_09.wav' },
  { from: 2698, duration: 262, src: 'audio/wa_vo/wa_10.wav' },
] as const;

const WA_CAPTIONS = [
  { from: 230, duration: 200, text: 'OFFICIAL META CLOUD API v27.0 · COEXISTENCE MODE · 0% MARKUP' },
  { from: 460, duration: 265, text: 'LIVE API SYNC · GREEN QUALITY · 100K/24H TIER · AUTO STOP GUARD' },
  { from: 820, duration: 415, text: 'TYPE 1 SENTENCE → GENERATE → LIVE IPHONE 16 PRO COPY_CODE COUPON' },
  { from: 1270, duration: 460, text: 'LIVE 5-STAGE FUNNEL COUNTERS → 1-CLICK SMART RETARGETING (6,180 LEADS)' },
  { from: 1765, duration: 295, text: 'DRAG NODES · CONNECT BEZIER WIRES · LIVE WEBHOOK EXECUTION' },
  { from: 2095, duration: 300, text: 'AI BOT REPLY → 1-CLICK HUMAN TAKEOVER → /PRICING CANNED REPLY' },
  { from: 2430, duration: 245, text: '15 DEDICATED WHATSAPP MCP TOOLS · CLAUDE · CHATGPT · CURSOR · N8N' },
] as const;

const WA_FLASH_CUTS = [
  WA_SHOTS.s02_landing.from,
  WA_SHOTS.s03_health.from,
  WA_SHOTS.s04_template.from,
  WA_SHOTS.s05_funnel.from,
  WA_SHOTS.s07_flows.from,
  WA_SHOTS.s08_inbox.from,
  WA_SHOTS.s09_mcp.from,
  WA_SHOTS.s10_outro.from,
];

const WA_SFX: { from: number; src: string; volume: number }[] = [
  { from: 6, src: 'bass.mp3', volume: 0.48 },
  { from: 212, src: 'whip.mp3', volume: 0.46 },
  { from: 442, src: 'whip.mp3', volume: 0.46 },
  { from: 481, src: 'chime.mp3', volume: 0.44 },   // Health LIVE sync
  { from: 623, src: 'click.mp3', volume: 0.50 },   // Auto STOP Guard click
  { from: 737, src: 'whip.mp3', volume: 0.42 },
  { from: 802, src: 'whip.mp3', volume: 0.46 },
  { from: 830, src: 'keycap.mp3', volume: 0.48 },  // Typing prompt
  { from: 926, src: 'click.mp3', volume: 0.55 },   // Click Generate
  { from: 1020, src: 'chime.mp3', volume: 0.52 },  // iPhone message arrives
  { from: 1115, src: 'click.mp3', volume: 0.50 },  // Tap Copy Code SAVE25
  { from: 1252, src: 'whip.mp3', volume: 0.46 },
  { from: 1590, src: 'click.mp3', volume: 0.55 },  // Click Read, No Reply Retarget
  { from: 1600, src: 'chime.mp3', volume: 0.52 },  // Retarget Launched Toast
  { from: 1742, src: 'whip.mp3', volume: 0.46 },
  { from: 1765, src: 'click.mp3', volume: 0.44 },  // Grab node
  { from: 1840, src: 'click.mp3', volume: 0.50 },  // Drop node
  { from: 2040, src: 'chime.mp3', volume: 0.46 },  // Signal pulse completes
  { from: 2072, src: 'whip.mp3', volume: 0.46 },
  { from: 2135, src: 'chime.mp3', volume: 0.40 },  // AI Bot replies
  { from: 2202, src: 'click.mp3', volume: 0.52 },  // Click Human Takeover
  { from: 2273, src: 'click.mp3', volume: 0.48 },  // Click /pricing
  { from: 2316, src: 'chime.mp3', volume: 0.50 },  // Message sent ✓✓
  { from: 2407, src: 'whip.mp3', volume: 0.46 },
  { from: 2428, src: 'keycap.mp3', volume: 0.58 }, // ⌘K press
  { from: 2566, src: 'chime.mp3', volume: 0.46 },  // MCP tool 1 done
  { from: 2624, src: 'chime.mp3', volume: 0.48 },  // MCP tool 3 done
  { from: 2692, src: 'bass.mp3', volume: 0.58 },
  { from: 2735, src: 'chime.mp3', volume: 0.46 },
];

/** Shot 2: Real Live /whatsapp Landing Page 2.5D Oblique Flyover */
const SceneWaLanding: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 960, cy: 420, zoom: 1.38, rotX: 18, rotY: -11, rotZ: -1.5, persp: 1350 },
    { frame: 115, cx: 960, cy: 1050, zoom: 1.24, rotX: 9, rotY: 7, rotZ: 0.8, persp: 1450 },
    { frame: 225, cx: 960, cy: 1850, zoom: 1.32, rotX: 13, rotY: -4, rotZ: 0, persp: 1450 },
  ];
  return (
    <PageCam
      src="textures/flowcrisp/whatsapp-full.png"
      pageH={layout.whatsapp.pageH}
      keys={keys}
    />
  );
};

/** Shot 10: Luxury WhatsApp Studio Sign-Off + Full 2s Clean Hold */
const SceneWaOutro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slam = spring({ frame: frame - 8, fps, config: { damping: 14, stiffness: 150 } });
  const subT = interpolate(frame, [26, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const ctaT = interpolate(frame, [46, 70], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(circle at 28% 25%, rgba(16,185,129,0.22), transparent 50%), radial-gradient(circle at 75% 78%, rgba(99,102,241,0.18), transparent 50%), #070a10',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div style={{ position: 'relative', textAlign: 'center', maxWidth: 1440 }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 26px',
            borderRadius: 999,
            background: 'rgba(16,185,129,0.16)',
            border: '1px solid rgba(52,211,153,0.45)',
            color: '#6ee7b7',
            fontSize: 19,
            fontWeight: 800,
            letterSpacing: '0.1em',
            marginBottom: 28,
            opacity: subT,
          }}
        >
          OFFICIAL META CLOUD API v27.0 · 0% MARKUP · PUBLIC BETA FREE ($0/MO)
        </div>
        <div
          style={{
            fontSize: 122,
            fontWeight: 900,
            letterSpacing: '-0.045em',
            color: '#ffffff',
            lineHeight: 1.02,
            transform: `scale(${1.22 - 0.22 * slam})`,
            opacity: slam,
          }}
        >
          FlowCrisp <span style={{ color: '#34d399' }}>WhatsApp</span>
        </div>
        <div
          style={{
            marginTop: 22,
            fontSize: 32,
            fontWeight: 600,
            color: '#cbd5e1',
            opacity: subT,
          }}
        >
          Coexistence · AI Templates · 5-Stage Retargeting · Visual Flows · 3-Col CRM · 15 MCP Tools
        </div>
        <div
          style={{
            marginTop: 42,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            padding: '20px 48px',
            borderRadius: 999,
            background: 'linear-gradient(135deg, #10b981, #4f46e5)',
            color: '#ffffff',
            fontSize: 30,
            fontWeight: 800,
            boxShadow: '0 24px 64px rgba(16,185,129,0.40)',
            opacity: ctaT,
            transform: `translateY(${(1 - ctaT) * 18}px)`,
          }}
        >
          Start Free at flowcrisp.com →
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const WhatsAppMain: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#070a10' }}>
      {/* Subtle Studio BGM Bed */}
      <Audio
        src={staticFile('audio/bgm.mp3')}
        loop
        volume={(f) => {
          const fadeIn = interpolate(f, [0, 24], [0, 0.18], { extrapolateRight: 'clamp' });
          const fadeOut = interpolate(f, [WA_PROMO_TOTAL - 50, WA_PROMO_TOTAL], [0.18, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return Math.min(fadeIn, fadeOut);
        }}
      />

      {/* 10 Dedicated WhatsApp-Only Eric 1.0x VO Tracks */}
      {WA_VO_TRACKS.map((v, i) => (
        <Sequence key={`wa-vo-${i}`} from={v.from} durationInFrames={v.duration}>
          <Audio src={staticFile(v.src)} volume={1.0} />
        </Sequence>
      ))}

      {/* 29 Frame-Exact Interactive SFX */}
      {WA_SFX.map((s, i) => (
        <Sequence key={`wa-sfx-${i}`} from={s.from} durationInFrames={60}>
          <Audio src={staticFile(`audio/${s.src}`)} volume={s.volume} />
        </Sequence>
      ))}

      {/* 10 Live Interactive WhatsApp Studio Cinema Shots */}
      <Sequence from={WA_SHOTS.s01_hook.from} durationInFrames={WA_SHOTS.s01_hook.duration}>
        <PaperTitleCard
          duration={WA_SHOTS.s01_hook.duration}
          words={parseWords('Still paying *20%* markup on WhatsApp broadcasts?')}
          sub="EXTRA MARKUP CHARGED BY LEGACY BSPS"
          subDigits="20%"
          paper="#fff1f2"
          ink="#18181b"
          accent="#e11d48"
          muted="#71717a"
        />
      </Sequence>

      <Sequence from={WA_SHOTS.s02_landing.from} durationInFrames={WA_SHOTS.s02_landing.duration}>
        <SceneWaLanding />
      </Sequence>

      <Sequence from={WA_SHOTS.s03_health.from} durationInFrames={WA_SHOTS.s03_health.duration}>
        <LiveSceneHealth />
      </Sequence>

      <Sequence from={WA_SHOTS.s04_card_tpl.from} durationInFrames={WA_SHOTS.s04_card_tpl.duration}>
        <PaperTitleCard
          duration={WA_SHOTS.s04_card_tpl.duration}
          words={parseWords('Type one line. Build *Meta-ready* templates.')}
          sub="SECONDS WITH AI TEMPLATE STUDIO"
          subDigits="5"
          paper="#ecfdf5"
          ink="#062119"
          accent="#059669"
          muted="#0f5132"
        />
      </Sequence>

      <Sequence from={WA_SHOTS.s04_template.from} durationInFrames={WA_SHOTS.s04_template.duration}>
        <LiveSceneAiTemplate />
      </Sequence>

      <Sequence from={WA_SHOTS.s05_funnel.from} durationInFrames={WA_SHOTS.s05_funnel.duration}>
        <LiveSceneFunnelAndRetarget />
      </Sequence>

      <Sequence from={WA_SHOTS.s07_flows.from} durationInFrames={WA_SHOTS.s07_flows.duration}>
        <LiveSceneFlowBuilder />
      </Sequence>

      <Sequence from={WA_SHOTS.s08_inbox.from} durationInFrames={WA_SHOTS.s08_inbox.duration}>
        <LiveSceneTeamInbox />
      </Sequence>

      <Sequence from={WA_SHOTS.s09_mcp.from} durationInFrames={WA_SHOTS.s09_mcp.duration}>
        <LiveSceneMcpExec />
      </Sequence>

      <Sequence from={WA_SHOTS.s10_outro.from} durationInFrames={WA_SHOTS.s10_outro.duration}>
        <SceneWaOutro />
      </Sequence>

      {/* Editorial Bottom Captions */}
      {WA_CAPTIONS.map((c, i) => (
        <Sequence key={`wa-cap-${i}`} from={c.from} durationInFrames={c.duration}>
          <Caption text={c.text} duration={c.duration} />
        </Sequence>
      ))}

      {/* 10-Frame Flash Cuts Straddling Hard Transitions */}
      {WA_FLASH_CUTS.map((at, i) => (
        <Sequence key={`wa-flash-${i}`} from={at - 5} durationInFrames={10}>
          <FlashCut />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
