import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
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

export const WA_PROMO_TOTAL = 2970; // 99.0s @ 30fps

export const WA_SHOTS = {
  s01_hook: { from: 0, duration: 215 },           // 0.00–7.17s  Problem Hook Card (20% markup)
  s02_landing: { from: 215, duration: 230 },      // 7.17–14.83s Live /whatsapp 2.5D Hero Flyover
  s03_health: { from: 445, duration: 295 },       // 14.83–24.67s Executive Health Bar Macro Sweep
  s04_card_tpl: { from: 740, duration: 65 },      // 24.67–26.83s Title Card: 5-Sec AI Templates
  s04_template: { from: 805, duration: 450 },     // 26.83–41.83s AI Template Studio + iPhone 16 Pro Macro
  s05_funnel: { from: 1255, duration: 245 },      // 41.83–50.00s 5-Stage Broadcast Funnel Dolly
  s06_retarget: { from: 1500, duration: 245 },    // 50.00–58.17s 1-Click Smart Retargeting Macro
  s07_flows: { from: 1745, duration: 330 },       // 58.17–69.17s Visual Drag-and-Drop Flow Builder Sweep
  s08_inbox: { from: 2075, duration: 335 },       // 69.17–80.33s 3-Column Team Inbox + CRM Inspector
  s09_mcp: { from: 2410, duration: 280 },         // 80.33–89.67s 15 WhatsApp MCP Tools + 3D Fan-Out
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
  { from: 460, duration: 265, text: 'LIVE API STATUS · GREEN QUALITY RATING · 100K/24H TIER · 99.4% DELIVERY' },
  { from: 820, duration: 415, text: '5-SECOND AI TEMPLATE STUDIO · COPY_CODE COUPONS · LIVE IPHONE PREVIEW' },
  { from: 1270, duration: 215, text: '5-STAGE FUNNEL · SENT → DELIVERED ✓✓ → READ ✓✓ → REPLIED → FAILED' },
  { from: 1515, duration: 215, text: '1-CLICK SMART RETARGETING · FOLLOW UP READ-NO-REPLY LEADS INSTANTLY' },
  { from: 1765, duration: 295, text: 'VISUAL DRAG-AND-DROP CHATBOT BUILDER · BUTTONS · CRM TAGS · WEBHOOKS' },
  { from: 2095, duration: 300, text: '3-COLUMN LIVE TEAM INBOX · CRM NOTES · CANNED REPLIES · AI HANDOFF' },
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
  { from: 325, src: 'click.mp3', volume: 0.36 },
  { from: 442, src: 'whip.mp3', volume: 0.46 },
  { from: 545, src: 'chime.mp3', volume: 0.42 },
  { from: 737, src: 'whip.mp3', volume: 0.42 },
  { from: 802, src: 'whip.mp3', volume: 0.46 },
  { from: 910, src: 'keycap.mp3', volume: 0.48 },
  { from: 1050, src: 'chime.mp3', volume: 0.44 },
  { from: 1252, src: 'whip.mp3', volume: 0.46 },
  { from: 1380, src: 'click.mp3', volume: 0.40 },
  { from: 1510, src: 'click.mp3', volume: 0.46 },
  { from: 1615, src: 'chime.mp3', volume: 0.46 },
  { from: 1742, src: 'whip.mp3', volume: 0.46 },
  { from: 1875, src: 'click.mp3', volume: 0.38 },
  { from: 1990, src: 'chime.mp3', volume: 0.40 },
  { from: 2072, src: 'whip.mp3', volume: 0.46 },
  { from: 2210, src: 'click.mp3', volume: 0.42 },
  { from: 2330, src: 'chime.mp3', volume: 0.42 },
  { from: 2407, src: 'whip.mp3', volume: 0.46 },
  { from: 2460, src: 'keycap.mp3', volume: 0.46 },
  { from: 2560, src: 'click.mp3', volume: 0.42 },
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

/** Shot 3: Executive Health Bar & Coexistence 2.5D Macro Sweep */
const SceneWaHealth: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 520, cy: 380, zoom: 1.72, rotX: 16, rotY: -12, rotZ: -1.2, persp: 1300 },
    { frame: 120, cx: 1360, cy: 390, zoom: 1.65, rotX: 12, rotY: 10, rotZ: 1.0, persp: 1350 },
    { frame: 230, cx: 960, cy: 560, zoom: 1.06, rotX: 6, rotY: 0, rotZ: 0, persp: 1500 },
    { frame: 290, cx: 960, cy: 560, zoom: 1.02, rotX: 3, rotY: 0, rotZ: 0, persp: 1550 },
  ];
  return <PageCam src="textures/wa_studio/plate-health.png" pageH={1080} keys={keys} />;
};

/** Shot 4: 5-Second AI Template Studio → Live iPhone 16 Pro 2.5D Orbit */
const SceneWaTemplate: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 640, cy: 360, zoom: 1.56, rotX: 15, rotY: 11, rotZ: 1.0, persp: 1350 },
    { frame: 150, cx: 680, cy: 620, zoom: 1.52, rotX: 10, rotY: 6, rotZ: 0.4, persp: 1400 },
    { frame: 280, cx: 1540, cy: 540, zoom: 1.62, rotX: 12, rotY: -12, rotZ: -1.2, persp: 1300 },
    { frame: 390, cx: 960, cy: 540, zoom: 1.05, rotX: 5, rotY: 0, rotZ: 0, persp: 1550 },
    { frame: 445, cx: 960, cy: 540, zoom: 1.02, rotX: 2, rotY: 0, rotZ: 0, persp: 1600 },
  ];
  return <PageCam src="textures/wa_studio/plate-ai-template.png" pageH={1080} keys={keys} />;
};

/** Shot 5: 5-Stage Broadcast Funnel Left-to-Right 2.5D Dolly */
const SceneWaFunnel: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 460, cy: 420, zoom: 1.72, rotX: 15, rotY: -10, rotZ: -0.8, persp: 1350 },
    { frame: 135, cx: 1440, cy: 420, zoom: 1.68, rotX: 12, rotY: 10, rotZ: 0.8, persp: 1350 },
    { frame: 240, cx: 960, cy: 480, zoom: 1.12, rotX: 7, rotY: 0, rotZ: 0, persp: 1500 },
  ];
  return <PageCam src="textures/wa_studio/plate-funnel-retarget.png" pageH={1080} keys={keys} />;
};

/** Shot 6: 1-Click Smart Retargeting Macro Dive */
const SceneWaRetarget: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 960, cy: 520, zoom: 1.14, rotX: 8, rotY: 0, rotZ: 0, persp: 1450 },
    { frame: 95, cx: 560, cy: 640, zoom: 1.78, rotX: 14, rotY: -9, rotZ: -0.8, persp: 1300 },
    { frame: 185, cx: 1380, cy: 640, zoom: 1.68, rotX: 12, rotY: 9, rotZ: 0.8, persp: 1350 },
    { frame: 240, cx: 960, cy: 560, zoom: 1.06, rotX: 4, rotY: 0, rotZ: 0, persp: 1550 },
  ];
  return <PageCam src="textures/wa_studio/plate-funnel-retarget.png" pageH={1080} keys={keys} />;
};

/** Shot 7: Visual Drag-and-Drop Chatbot Flow Builder Blueprint Sweep */
const SceneWaFlows: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 420, cy: 560, zoom: 1.66, rotX: 16, rotY: -12, rotZ: -1.2, persp: 1300 },
    { frame: 115, cx: 920, cy: 500, zoom: 1.56, rotX: 12, rotY: -3, rotZ: 0, persp: 1380 },
    { frame: 225, cx: 1440, cy: 460, zoom: 1.58, rotX: 14, rotY: 11, rotZ: 1.0, persp: 1350 },
    { frame: 325, cx: 960, cy: 540, zoom: 1.04, rotX: 4, rotY: 0, rotZ: 0, persp: 1550 },
  ];
  return <PageCam src="textures/wa_studio/plate-flow-builder.png" pageH={1080} keys={keys} />;
};

/** Shot 8: 3-Column Live Team Inbox + CRM Profile Inspector 2.5D Sweep */
const SceneWaInbox: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 360, cy: 540, zoom: 1.62, rotX: 14, rotY: -11, rotZ: -1.0, persp: 1350 },
    { frame: 115, cx: 960, cy: 540, zoom: 1.48, rotX: 10, rotY: 0, rotZ: 0, persp: 1450 },
    { frame: 225, cx: 1540, cy: 560, zoom: 1.64, rotX: 14, rotY: 11, rotZ: 1.0, persp: 1350 },
    { frame: 330, cx: 960, cy: 540, zoom: 1.03, rotX: 4, rotY: 0, rotZ: 0, persp: 1550 },
  ];
  return <PageCam src="textures/wa_studio/plate-team-inbox.png" pageH={1080} keys={keys} />;
};

/** Shot 9: 15 WhatsApp MCP Tools → 3D WhatsApp Studio Group Photo Fan-Out */
const SceneWaMcpAndGroup: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < 165) {
    const keys: CamKey[] = [
      { frame: 0, cx: 960, cy: 520, zoom: 1.48, rotX: 15, rotY: -8, rotZ: -0.8, persp: 1350 },
      { frame: 95, cx: 960, cy: 560, zoom: 1.18, rotX: 6, rotY: 6, rotZ: 0.5, persp: 1450 },
      { frame: 162, cx: 960, cy: 540, zoom: 1.04, rotX: 2, rotY: 0, rotZ: 0, persp: 1550 },
    ];
    return <PageCam src="textures/wa_studio/plate-mcp-tools.png" pageH={1080} keys={keys} />;
  }

  const lf = frame - 165;
  const sCenter = spring({ frame: lf - 2, fps, config: { damping: 16, stiffness: 115 } });
  const sLeft = spring({ frame: lf - 10, fps, config: { damping: 16, stiffness: 110 } });
  const sRight = spring({ frame: lf - 18, fps, config: { damping: 16, stiffness: 110 } });
  const drift = interpolate(lf, [0, 115], [0, -16], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(16,185,129,0.20), transparent 55%), #070b11',
        perspective: 1800,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 760,
          borderRadius: 22,
          overflow: 'hidden',
          border: '1px solid rgba(52,211,153,0.40)',
          boxShadow: '0 36px 90px rgba(0,0,0,0.68)',
          transform: `translate3d(${-480 * sLeft}px, ${34 + drift}px, -140px) rotateY(22deg) scale(${0.82 + 0.12 * sLeft})`,
          opacity: sLeft,
        }}
      >
        <Img src={staticFile('textures/wa_studio/plate-ai-template.png')} style={{ width: '100%', display: 'block' }} />
      </div>
      <div
        style={{
          position: 'absolute',
          width: 760,
          borderRadius: 22,
          overflow: 'hidden',
          border: '1px solid rgba(99,102,241,0.42)',
          boxShadow: '0 36px 90px rgba(0,0,0,0.68)',
          transform: `translate3d(${480 * sRight}px, ${34 + drift}px, -140px) rotateY(-22deg) scale(${0.82 + 0.12 * sRight})`,
          opacity: sRight,
        }}
      >
        <Img src={staticFile('textures/wa_studio/plate-team-inbox.png')} style={{ width: '100%', display: 'block' }} />
      </div>
      <div
        style={{
          position: 'relative',
          width: 850,
          borderRadius: 24,
          overflow: 'hidden',
          border: '1.5px solid rgba(52,211,153,0.55)',
          boxShadow: '0 44px 110px rgba(0,0,0,0.82)',
          transform: `translate3d(0px, ${-14 + drift}px, 40px) scale(${0.86 + 0.14 * sCenter})`,
          opacity: sCenter,
        }}
      >
        <Img src={staticFile('textures/wa_studio/plate-flow-builder.png')} style={{ width: '100%', display: 'block' }} />
      </div>
    </AbsoluteFill>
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

      {/* 24 Frame-Pinned Cinematic SFX */}
      {WA_SFX.map((s, i) => (
        <Sequence key={`wa-sfx-${i}`} from={s.from} durationInFrames={60}>
          <Audio src={staticFile(`audio/${s.src}`)} volume={s.volume} />
        </Sequence>
      ))}

      {/* 10 Deep WhatsApp Studio Cinema Shots */}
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
        <SceneWaHealth />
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
        <SceneWaTemplate />
      </Sequence>

      <Sequence from={WA_SHOTS.s05_funnel.from} durationInFrames={WA_SHOTS.s05_funnel.duration}>
        <SceneWaFunnel />
      </Sequence>

      <Sequence from={WA_SHOTS.s06_retarget.from} durationInFrames={WA_SHOTS.s06_retarget.duration}>
        <SceneWaRetarget />
      </Sequence>

      <Sequence from={WA_SHOTS.s07_flows.from} durationInFrames={WA_SHOTS.s07_flows.duration}>
        <SceneWaFlows />
      </Sequence>

      <Sequence from={WA_SHOTS.s08_inbox.from} durationInFrames={WA_SHOTS.s08_inbox.duration}>
        <SceneWaInbox />
      </Sequence>

      <Sequence from={WA_SHOTS.s09_mcp.from} durationInFrames={WA_SHOTS.s09_mcp.duration}>
        <SceneWaMcpAndGroup />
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
