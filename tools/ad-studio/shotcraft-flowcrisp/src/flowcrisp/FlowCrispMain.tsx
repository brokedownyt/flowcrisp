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

export const FLOWCRISP_TOTAL = 1350; // 45.0s @ 30fps

export const FC_SHOTS = {
  open: { from: 0, duration: 210 },          // 0.0–7.0s  Brand wordmark + 2.5D Home flyover
  card1: { from: 210, duration: 65 },        // 7.0–9.17s Title card + 30 MCP odometer
  social: { from: 275, duration: 200 },      // 9.17–15.83s Real /social 2.5D macro sweep
  card2: { from: 475, duration: 65 },        // 15.83–18.0s Title card + 0% Markup odometer
  whatsapp: { from: 540, duration: 220 },    // 18.0–25.33s Real /whatsapp 2.5D macro sweep
  card3: { from: 760, duration: 65 },        // 25.33–27.5s Title card + 30 MCP Tools
  mcpPricing: { from: 825, duration: 200 },  // 27.5–34.17s Real Home MCP & Beta Free sections
  groupPhoto: { from: 1025, duration: 120 }, // 34.17–38.17s 3-Page 3D Group Photo Assembly
  outro: { from: 1145, duration: 205 },      // 38.17–45.0s Cinematic Wordmark Slam + 2s hold
} as const;

const FC_CAPTIONS = [
  { from: 82, duration: 118, text: 'FLOWCRISP.COM · SOCIAL + WHATSAPP + 30 UNIFIED MCP TOOLS' },
  { from: 290, duration: 170, text: '7 SOCIAL PLATFORMS · VISUAL CALENDAR · YOUTUBE OUTLIER EXPLORER' },
  { from: 556, duration: 190, text: 'OFFICIAL META CLOUD API v27.0 · VISUAL FLOWS · 5-STAGE RETARGETING' },
  { from: 840, duration: 170, text: 'CLAUDE · CHATGPT · CURSOR · N8N · PUBLIC BETA FREE ($0/MO)' },
] as const;

const FC_FLASH_CUTS = [
  FC_SHOTS.social.from,
  FC_SHOTS.whatsapp.from,
  FC_SHOTS.mcpPricing.from,
  FC_SHOTS.groupPhoto.from,
];

const FC_SFX: { from: number; src: string; volume: number }[] = [
  { from: 8, src: 'bass.mp3', volume: 0.52 },
  { from: 66, src: 'whip.mp3', volume: 0.45 },
  { from: 206, src: 'whip.mp3', volume: 0.42 },
  { from: 224, src: 'click.mp3', volume: 0.45 },
  { from: 272, src: 'whip.mp3', volume: 0.48 },
  { from: 360, src: 'click.mp3', volume: 0.38 },
  { from: 472, src: 'whip.mp3', volume: 0.42 },
  { from: 492, src: 'chime.mp3', volume: 0.40 },
  { from: 537, src: 'whip.mp3', volume: 0.48 },
  { from: 640, src: 'click.mp3', volume: 0.38 },
  { from: 757, src: 'whip.mp3', volume: 0.42 },
  { from: 778, src: 'keycap.mp3', volume: 0.48 },
  { from: 822, src: 'whip.mp3', volume: 0.48 },
  { from: 1022, src: 'whip.mp3', volume: 0.50 },
  { from: 1060, src: 'click.mp3', volume: 0.42 },
  { from: 1148, src: 'bass.mp3', volume: 0.60 },
  { from: 1175, src: 'chime.mp3', volume: 0.46 },
];

/** Shot 1: Luxury Brand Open → Real Home Page 2.5D Oblique Flyover */
const SceneFlowOpen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const introOpacity = interpolate(frame, [56, 74], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const logoSpring = spring({ frame: frame - 4, fps, config: { damping: 16, stiffness: 130 } });
  const ruleScale = interpolate(frame, [18, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.25, 0, 0.15, 1),
  });

  const homeKeys: CamKey[] = [
    { frame: 64, cx: 960, cy: 420, zoom: 1.48, rotX: 20, rotY: -12, rotZ: -2, persp: 1300 },
    { frame: 130, cx: 960, cy: 560, zoom: 1.06, rotX: 8, rotY: 5, rotZ: 0.5, persp: 1500 },
    { frame: 205, cx: 960, cy: 1050, zoom: 1.32, rotX: 12, rotY: -4, rotZ: 0, persp: 1400 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: '#090c14' }}>
      {frame >= 58 ? (
        <PageCam
          src="textures/flowcrisp/home-full.png"
          pageH={layout.home.pageH}
          keys={homeKeys}
        />
      ) : null}

      {introOpacity > 0 ? (
        <AbsoluteFill
          style={{
            opacity: introOpacity,
            background:
              'radial-gradient(circle at 30% 25%, rgba(99,102,241,0.22), transparent 48%), radial-gradient(circle at 75% 75%, rgba(16,185,129,0.18), transparent 48%), #090c14',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <div style={{ textAlign: 'center', transform: `scale(${0.86 + 0.14 * logoSpring})` }}>
            <div
              style={{
                width: 96,
                height: 96,
                margin: '0 auto 28px',
                borderRadius: 26,
                background: 'linear-gradient(135deg, #6366f1, #10b981)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 52,
                fontWeight: 900,
                color: '#fff',
                boxShadow: '0 24px 70px rgba(99,102,241,0.45)',
              }}
            >
              F
            </div>
            <div
              style={{
                fontSize: 112,
                fontWeight: 900,
                letterSpacing: '-0.04em',
                color: '#f8fafc',
                lineHeight: 1,
              }}
            >
              FlowCrisp
            </div>
            <div
              style={{
                height: 5,
                width: 240,
                margin: '26px auto 0',
                borderRadius: 4,
                background: 'linear-gradient(90deg, #6366f1, #10b981)',
                transform: `scaleX(${ruleScale})`,
              }}
            />
            <div
              style={{
                marginTop: 22,
                fontSize: 22,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: '#94a3b8',
                fontWeight: 600,
              }}
            >
              SOCIAL · WHATSAPP · 30 AI MCP TOOLS
            </div>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/** Shot 3: Real /social Page 2.5D Oblique Camera Sweep */
const SceneSocialLive: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 960, cy: 460, zoom: 1.38, rotX: 18, rotY: 11, rotZ: 1.5, persp: 1350 },
    { frame: 95, cx: 960, cy: 1380, zoom: 1.48, rotX: 10, rotY: -8, rotZ: -1, persp: 1400 },
    { frame: 195, cx: 960, cy: 2350, zoom: 1.16, rotX: 14, rotY: 4, rotZ: 0, persp: 1450 },
  ];
  return (
    <PageCam
      src="textures/flowcrisp/social-full.png"
      pageH={layout.social.pageH}
      keys={keys}
    />
  );
};

/** Shot 5: Real /whatsapp Page 2.5D Oblique Camera Sweep */
const SceneWhatsAppLive: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 960, cy: 460, zoom: 1.42, rotX: 19, rotY: -12, rotZ: -1.5, persp: 1350 },
    { frame: 105, cx: 960, cy: 1680, zoom: 1.54, rotX: 9, rotY: 9, rotZ: 1, persp: 1400 },
    { frame: 215, cx: 960, cy: 2980, zoom: 1.18, rotX: 15, rotY: -5, rotZ: 0, persp: 1450 },
  ];
  return (
    <PageCam
      src="textures/flowcrisp/whatsapp-full.png"
      pageH={layout.whatsapp.pageH}
      keys={keys}
    />
  );
};

/** Shot 7: Real Home Page MCP Server & Public Beta Pricing 2.5D Close-Up */
const SceneMcpPricingLive: React.FC = () => {
  const keys: CamKey[] = [
    { frame: 0, cx: 960, cy: 3350, zoom: 1.38, rotX: 16, rotY: 10, rotZ: 1, persp: 1350 },
    { frame: 100, cx: 960, cy: 4450, zoom: 1.46, rotX: 8, rotY: -7, rotZ: -0.8, persp: 1450 },
    { frame: 195, cx: 960, cy: 5250, zoom: 1.14, rotX: 12, rotY: 0, rotZ: 0, persp: 1500 },
  ];
  return (
    <PageCam
      src="textures/flowcrisp/home-full.png"
      pageH={layout.home.pageH}
      keys={keys}
    />
  );
};

/** Shot 8: video-shotcraft Signature 3D Group Photo Fan-Out */
const SceneGroupPhoto: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sCenter = spring({ frame: frame - 4, fps, config: { damping: 16, stiffness: 110 } });
  const sLeft = spring({ frame: frame - 14, fps, config: { damping: 16, stiffness: 105 } });
  const sRight = spring({ frame: frame - 22, fps, config: { damping: 16, stiffness: 105 } });
  const drift = interpolate(frame, [0, 120], [0, -18], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(circle at 50% 40%, rgba(99,102,241,0.18), transparent 55%), #080b12',
        perspective: 1800,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {/* Left: Social Hero */}
      <div
        style={{
          position: 'absolute',
          width: 780,
          borderRadius: 22,
          overflow: 'hidden',
          border: '1px solid rgba(129,140,248,0.35)',
          boxShadow: '0 36px 90px rgba(0,0,0,0.65)',
          transform: `translate3d(${-480 * sLeft}px, ${36 + drift}px, -140px) rotateY(22deg) scale(${0.82 + 0.12 * sLeft})`,
          opacity: sLeft,
        }}
      >
        <Img src={staticFile('textures/flowcrisp/social-hero.png')} style={{ width: '100%', display: 'block' }} />
      </div>

      {/* Right: WhatsApp Hero */}
      <div
        style={{
          position: 'absolute',
          width: 780,
          borderRadius: 22,
          overflow: 'hidden',
          border: '1px solid rgba(52,211,153,0.4)',
          boxShadow: '0 36px 90px rgba(0,0,0,0.65)',
          transform: `translate3d(${480 * sRight}px, ${36 + drift}px, -140px) rotateY(-22deg) scale(${0.82 + 0.12 * sRight})`,
          opacity: sRight,
        }}
      >
        <Img src={staticFile('textures/flowcrisp/whatsapp-hero.png')} style={{ width: '100%', display: 'block' }} />
      </div>

      {/* Center: Home Hero */}
      <div
        style={{
          position: 'relative',
          width: 860,
          borderRadius: 24,
          overflow: 'hidden',
          border: '1.5px solid rgba(255,255,255,0.22)',
          boxShadow: '0 44px 110px rgba(0,0,0,0.78)',
          transform: `translate3d(0px, ${-14 + drift}px, 40px) scale(${0.86 + 0.14 * sCenter})`,
          opacity: sCenter,
        }}
      >
        <Img src={staticFile('textures/flowcrisp/home-hero.png')} style={{ width: '100%', display: 'block' }} />
      </div>
    </AbsoluteFill>
  );
};

/** Shot 9: Cinematic Outro Lockup with Defocused Product Backdrop + 2s Clean Hold */
const SceneFlowOutro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slam = spring({ frame: frame - 8, fps, config: { damping: 14, stiffness: 150 } });
  const subT = interpolate(frame, [26, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const ctaT = interpolate(frame, [44, 68], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: '#070a10', justifyContent: 'center', alignItems: 'center' }}>
      <Img
        src={staticFile('textures/flowcrisp/home-hero.png')}
        style={{
          position: 'absolute',
          width: 1920,
          height: 1080,
          objectFit: 'cover',
          opacity: 0.14,
          transform: 'scale(1.06)',
        }}
      />
      <div style={{ position: 'relative', textAlign: 'center', maxWidth: 1400 }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 24px',
            borderRadius: 999,
            background: 'rgba(16,185,129,0.16)',
            border: '1px solid rgba(52,211,153,0.45)',
            color: '#6ee7b7',
            fontSize: 18,
            fontWeight: 800,
            letterSpacing: '0.1em',
            marginBottom: 28,
            opacity: subT,
          }}
        >
          PUBLIC BETA LIVE · $0 / MONTH · NO CREDIT CARD REQUIRED
        </div>
        <div
          style={{
            fontSize: 136,
            fontWeight: 900,
            letterSpacing: '-0.045em',
            color: '#ffffff',
            lineHeight: 1,
            transform: `scale(${1.24 - 0.24 * slam})`,
            opacity: slam,
          }}
        >
          FlowCrisp
        </div>
        <div
          style={{
            marginTop: 22,
            fontSize: 34,
            fontWeight: 600,
            color: '#cbd5e1',
            opacity: subT,
          }}
        >
          Social Publishing · WhatsApp Cloud API (0% Markup) · 30 Unified MCP Tools
        </div>
        <div
          style={{
            marginTop: 40,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            padding: '18px 44px',
            borderRadius: 999,
            background: 'linear-gradient(135deg, #6366f1, #10b981)',
            color: '#ffffff',
            fontSize: 28,
            fontWeight: 800,
            boxShadow: '0 22px 60px rgba(16,185,129,0.38)',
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

export const FlowCrispMain: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#090c14' }}>
      {/* Studio BGM Bed (looped softly underneath VO + SFX) */}
      <Audio
        src={staticFile('audio/bgm.mp3')}
        loop
        volume={(f) => {
          const fadeIn = interpolate(f, [0, 24], [0, 0.20], { extrapolateRight: 'clamp' });
          const fadeOut = interpolate(f, [FLOWCRISP_TOTAL - 45, FLOWCRISP_TOTAL], [0.20, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return Math.min(fadeIn, fadeOut);
        }}
      />

      {/* Natural Eric 1.0x Voiceover synced to key cinema beats */}
      <Sequence from={10} durationInFrames={220}>
        <Audio src={staticFile('audio/vo/vo_02.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={280} durationInFrames={250}>
        <Audio src={staticFile('audio/vo/vo_04.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={544} durationInFrames={335}>
        <Audio src={staticFile('audio/vo/vo_05.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={890} durationInFrames={260}>
        <Audio src={staticFile('audio/vo/vo_11.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={1160} durationInFrames={160}>
        <Audio src={staticFile('audio/vo/vo_12.mp3')} volume={1.0} />
      </Sequence>

      {/* Frame-Pinned Cinematic SFX */}
      {FC_SFX.map((s, i) => (
        <Sequence key={`fc-sfx-${i}`} from={s.from} durationInFrames={60}>
          <Audio src={staticFile(`audio/${s.src}`)} volume={s.volume} />
        </Sequence>
      ))}

      {/* 9 Cinema Shots */}
      <Sequence from={FC_SHOTS.open.from} durationInFrames={FC_SHOTS.open.duration}>
        <SceneFlowOpen />
      </Sequence>

      <Sequence from={FC_SHOTS.card1.from} durationInFrames={FC_SHOTS.card1.duration}>
        <PaperTitleCard
          duration={FC_SHOTS.card1.duration}
          words={parseWords('Two flagship apps, *one* clean workspace.')}
          sub="UNIFIED MCP TOOLS ONLINE"
          subDigits="30"
          paper="#eef2ff"
          ink="#090d16"
          accent="#4f46e5"
          muted="#475569"
        />
      </Sequence>

      <Sequence from={FC_SHOTS.social.from} durationInFrames={FC_SHOTS.social.duration}>
        <SceneSocialLive />
      </Sequence>

      <Sequence from={FC_SHOTS.card2.from} durationInFrames={FC_SHOTS.card2.duration}>
        <PaperTitleCard
          duration={FC_SHOTS.card2.duration}
          words={parseWords('Official WhatsApp Cloud API. *Zero* markup.')}
          sub="PER-MESSAGE META MARKUP"
          subDigits="0%"
          paper="#ecfdf5"
          ink="#062119"
          accent="#059669"
          muted="#0f5132"
        />
      </Sequence>

      <Sequence from={FC_SHOTS.whatsapp.from} durationInFrames={FC_SHOTS.whatsapp.duration}>
        <SceneWhatsAppLive />
      </Sequence>

      <Sequence from={FC_SHOTS.card3.from} durationInFrames={FC_SHOTS.card3.duration}>
        <PaperTitleCard
          duration={FC_SHOTS.card3.duration}
          words={parseWords('Control everything from *Claude* & ChatGPT.')}
          sub="MCP TOOLS AT /API/MCP"
          subDigits="30"
          paper="#f5f3ff"
          ink="#0f172a"
          accent="#6366f1"
          muted="#475569"
        />
      </Sequence>

      <Sequence from={FC_SHOTS.mcpPricing.from} durationInFrames={FC_SHOTS.mcpPricing.duration}>
        <SceneMcpPricingLive />
      </Sequence>

      <Sequence from={FC_SHOTS.groupPhoto.from} durationInFrames={FC_SHOTS.groupPhoto.duration}>
        <SceneGroupPhoto />
      </Sequence>

      <Sequence from={FC_SHOTS.outro.from} durationInFrames={FC_SHOTS.outro.duration}>
        <SceneFlowOutro />
      </Sequence>

      {/* Editorial Bottom Captions */}
      {FC_CAPTIONS.map((c, i) => (
        <Sequence key={`fc-cap-${i}`} from={c.from} durationInFrames={c.duration}>
          <Caption text={c.text} duration={c.duration} />
        </Sequence>
      ))}

      {/* 10-Frame Flash Cuts Straddling Hard Transitions */}
      {FC_FLASH_CUTS.map((at, i) => (
        <Sequence key={`fc-flash-${i}`} from={at - 5} durationInFrames={10}>
          <FlashCut />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
