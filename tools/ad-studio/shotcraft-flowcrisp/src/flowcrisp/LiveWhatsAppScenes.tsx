import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CamKey } from '../aifl/live/PageCam';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * 2.5D Cinema Camera Wrapper for LIVE interactive React UI scenes
 * Keeps video-shotcraft's smooth oblique perspective camera moves while
 * rendering real animated buttons, typing, cursor clicks, dragging, and live counters!
 */
export const LiveCam25D: React.FC<{
  keys: CamKey[];
  bg?: string;
  children: React.ReactNode;
}> = ({ keys, bg = '#070a10', children }) => {
  const frame = useCurrentFrame();
  let a = keys[0];
  let b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (frame >= keys[i].frame && frame <= keys[i + 1].frame) {
      a = keys[i];
      b = keys[i + 1];
      break;
    }
  }
  const t =
    a.frame === b.frame
      ? 1
      : interpolate(frame, [a.frame, b.frame], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.bezier(0.33, 0, 0.15, 1),
        });

  const cx = lerp(a.cx, b.cx, t);
  const cy = lerp(a.cy, b.cy, t);
  const zoom = lerp(a.zoom, b.zoom, t);
  const rotX = lerp(a.rotX ?? 0, b.rotX ?? 0, t);
  const rotY = lerp(a.rotY ?? 0, b.rotY ?? 0, t);
  const rotZ = lerp(a.rotZ ?? 0, b.rotZ ?? 0, t);
  const persp = lerp(a.persp ?? 1450, b.persp ?? 1450, t);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: bg }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          perspective: `${persp * zoom}px`,
          perspectiveOrigin: '960px 540px',
        }}
      >
        <div
          style={{
            position: 'absolute',
            width: 1920,
            height: 1080,
            zoom,
            transform: `translate(${960 / zoom - cx}px, ${540 / zoom - cy}px) rotateY(${rotY}deg) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transformStyle: 'preserve-3d',
          }}
        >
          {children}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Animated Studio Pointer Cursor with tactile click ring */
const LiveCursor: React.FC<{
  x: number;
  y: number;
  clickAt?: number[];
  dark?: boolean;
}> = ({ x, y, clickAt = [], dark = false }) => {
  const frame = useCurrentFrame();
  let clicking = false;
  let ringP = -1;
  for (const cf of clickAt) {
    if (frame >= cf && frame <= cf + 5) clicking = true;
    if (frame >= cf && frame <= cf + 16) ringP = (frame - cf) / 16;
  }
  return (
    <>
      {ringP >= 0 ? (
        <div
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: 56,
            height: 56,
            borderRadius: '50%',
            border: '4px solid #10b981',
            transform: `translate(-50%, -50%) scale(${0.35 + ringP * 1.45})`,
            opacity: 1 - ringP,
            pointerEvents: 'none',
            zIndex: 95,
          }}
        />
      ) : null}
      <svg
        width="38"
        height="38"
        viewBox="0 0 24 24"
        style={{
          position: 'absolute',
          left: x,
          top: y,
          transform: `scale(${clicking ? 0.84 : 1})`,
          transformOrigin: '4px 4px',
          filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.45))',
          pointerEvents: 'none',
          zIndex: 100,
        }}
      >
        <path
          fill={dark ? '#090d16' : '#ffffff'}
          stroke={dark ? '#ffffff' : '#090d16'}
          strokeWidth="1.6"
          d="M4 2l15 11-6.5 1.4L9 21z"
        />
      </svg>
    </>
  );
};

// ============================================================================
// SCENE 3: LIVE EXECUTIVE HEALTH BAR & COEXISTENCE TOGGLE (295 frames)
// ============================================================================
export const LiveSceneHealth: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const keys: CamKey[] = [
    { frame: 0, cx: 640, cy: 400, zoom: 1.42, rotX: 14, rotY: -10, rotZ: -0.8, persp: 1400 },
    { frame: 115, cx: 1280, cy: 420, zoom: 1.42, rotX: 10, rotY: 8, rotZ: 0.6, persp: 1450 },
    { frame: 215, cx: 960, cy: 560, zoom: 1.04, rotX: 4, rotY: 0, rotZ: 0, persp: 1550 },
    { frame: 290, cx: 960, cy: 560, zoom: 1.01, rotX: 2, rotY: 0, rotZ: 0, persp: 1600 },
  ];

  const connected = frame >= 36;
  const delivVal = (91.0 + 8.4 * clamp01((frame - 36) / 70)).toFixed(1);
  const activeChats = Math.round(142 * clamp01((frame - 45) / 65));
  const stopGuardOn = frame >= 180;
  const curX = interpolate(frame, [0, 140, 176, 230], [1480, 1320, 760, 820], { extrapolateRight: 'clamp' });
  const curY = interpolate(frame, [0, 140, 176, 230], [780, 440, 695, 740], { extrapolateRight: 'clamp' });
  const badgePop = spring({ frame: frame - 36, fps, config: { damping: 14, stiffness: 140 } });

  return (
    <LiveCam25D
      keys={keys}
      bg="radial-gradient(circle at 78% 18%, rgba(16,185,129,0.22), transparent 48%), linear-gradient(160deg, #ecfdf5 0%, #f0fdfa 55%, #e6fffa 100%)"
    >
      <div style={{ padding: '74px 104px', color: '#062119', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '8px 18px', borderRadius: 999, background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.38)', color: '#047857', fontSize: 15, fontWeight: 800, letterSpacing: '0.08em' }}>
          OFFICIAL META CLOUD API v27.0 + COEXISTENCE
        </div>
        <div style={{ marginTop: 14, fontSize: 56, fontWeight: 900, letterSpacing: '-0.03em' }}>
          Live Executive Health Bar
        </div>
        <div style={{ marginTop: 8, fontSize: 23, color: '#0f5132', fontWeight: 500 }}>
          Real-time Meta quality rating, messaging tier &amp; 0% markup — synced automatically.
        </div>

        {/* Live Health Strip */}
        <div style={{ marginTop: 42, background: '#fff', borderRadius: 24, border: '1.5px solid rgba(15,23,42,0.09)', boxShadow: '0 28px 75px rgba(6,33,25,0.10)', padding: '34px 40px', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 22 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#64748b', letterSpacing: '0.09em' }}>API STATUS</div>
            <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10, fontSize: 34, fontWeight: 900, color: connected ? '#059669' : '#d97706' }}>
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: connected ? '#10b981' : '#f59e0b', boxShadow: connected ? '0 0 18px #10b981' : 'none' }} />
              {connected ? 'LIVE' : 'SYNCING...'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#64748b', letterSpacing: '0.09em' }}>META QUALITY</div>
            <div style={{ marginTop: 14, transform: `scale(${0.8 + 0.2 * badgePop})` }}>
              <span style={{ padding: '8px 20px', borderRadius: 999, background: '#d1fae5', border: '1.5px solid #10b981', color: '#047857', fontSize: 23, fontWeight: 900 }}>
                GREEN · HIGH
              </span>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#64748b', letterSpacing: '0.09em' }}>MESSAGING TIER</div>
            <div style={{ marginTop: 14, fontSize: 34, fontWeight: 900, color: '#4f46e5' }}>100K / 24h</div>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#64748b', letterSpacing: '0.09em' }}>DELIVERY RATE</div>
            <div style={{ marginTop: 14, fontSize: 34, fontWeight: 900, color: '#059669' }}>{delivVal}%</div>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#64748b', letterSpacing: '0.09em' }}>FLOWCRISP MARKUP</div>
            <div style={{ marginTop: 14, fontSize: 34, fontWeight: 900, color: '#090d16' }}>0%</div>
          </div>
        </div>

        {/* Live Action Cards */}
        <div style={{ marginTop: 32, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
          <div style={{ background: '#fff', borderRadius: 22, padding: 30, border: '1.5px solid rgba(16,185,129,0.28)', boxShadow: '0 20px 50px rgba(6,33,25,0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 22, fontWeight: 800 }}>📱 Coexistence Mode</span>
              <span style={{ padding: '4px 12px', borderRadius: 99, background: '#d1fae5', color: '#047857', fontSize: 13, fontWeight: 800 }}>ACTIVE ✓</span>
            </div>
            <div style={{ marginTop: 12, fontSize: 17, color: '#334155', lineHeight: 1.55 }}>
              Mobile app + Cloud API synced live. <strong>{activeChats}</strong> active 24h conversations open right now.
            </div>
          </div>

          <div style={{ background: '#fff', borderRadius: 22, padding: 30, border: stopGuardOn ? '2px solid #10b981' : '1.5px solid #cbd5e1', boxShadow: '0 20px 50px rgba(6,33,25,0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 22, fontWeight: 800 }}>🛡️ Auto STOP Guard</span>
              <div style={{ width: 64, height: 34, borderRadius: 99, background: stopGuardOn ? '#10b981' : '#cbd5e1', padding: 4, display: 'flex', justifyContent: stopGuardOn ? 'flex-end' : 'flex-start' }}>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,0.25)' }} />
              </div>
            </div>
            <div style={{ marginTop: 12, fontSize: 17, color: '#334155', lineHeight: 1.55 }}>
              {stopGuardOn ? 'Enabled! Opted-out users auto-skipped to protect your GREEN rating.' : 'Click to auto-block unsubscribed users from broadcasts.'}
            </div>
          </div>

          <div style={{ background: '#fff', borderRadius: 22, padding: 30, border: '1.5px solid rgba(99,102,241,0.28)', boxShadow: '0 20px 50px rgba(6,33,25,0.08)' }}>
            <div style={{ fontSize: 22, fontWeight: 800 }}>⚡ 15 Dedicated MCP Tools</div>
            <div style={{ marginTop: 12, fontSize: 17, color: '#334155', lineHeight: 1.55 }}>
              Health checks, templates, retargeting &amp; visual flows — 100% controllable by AI agents.
            </div>
          </div>
        </div>
      </div>
      <LiveCursor x={curX} y={curY} clickAt={[178]} dark />
    </LiveCam25D>
  );
};

// ============================================================================
// SCENE 4: LIVE 5-SECOND AI TEMPLATE STUDIO + IPHONE 16 PRO (450 frames)
// ============================================================================
export const LiveSceneAiTemplate: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const keys: CamKey[] = [
    { frame: 0, cx: 650, cy: 360, zoom: 1.46, rotX: 14, rotY: 10, rotZ: 0.8, persp: 1380 },
    { frame: 155, cx: 690, cy: 610, zoom: 1.38, rotX: 9, rotY: 5, rotZ: 0.3, persp: 1420 },
    { frame: 255, cx: 1530, cy: 540, zoom: 1.48, rotX: 11, rotY: -11, rotZ: -1.0, persp: 1350 },
    { frame: 375, cx: 960, cy: 540, zoom: 1.03, rotX: 4, rotY: 0, rotZ: 0, persp: 1550 },
    { frame: 445, cx: 960, cy: 540, zoom: 1.01, rotX: 2, rotY: 0, rotZ: 0, persp: 1600 },
  ];

  const promptFull = 'Festive 25% off outdoor gate lights — coupon SAVE25';
  const typedChars = Math.floor(promptFull.length * clamp01((frame - 16) / 88));
  const typedText = promptFull.slice(0, typedChars);

  const clickedGen = frame >= 122;
  const generated = frame >= 142;
  const resSpring = spring({ frame: frame - 142, fps, config: { damping: 15, stiffness: 120 } });
  const msgSpring = spring({ frame: frame - 215, fps, config: { damping: 14, stiffness: 130 } });
  const copiedCoupon = frame >= 312;

  const curX = interpolate(frame, [0, 95, 120, 260, 310, 370], [420, 760, 1145, 1480, 1540, 1620], { extrapolateRight: 'clamp' });
  const curY = interpolate(frame, [0, 95, 120, 260, 310, 370], [420, 320, 320, 620, 695, 760], { extrapolateRight: 'clamp' });

  return (
    <LiveCam25D
      keys={keys}
      bg="radial-gradient(circle at 22% 20%, rgba(99,102,241,0.20), transparent 46%), radial-gradient(circle at 80% 80%, rgba(16,185,129,0.16), transparent 46%), #070a10"
    >
      <div style={{ position: 'relative', width: 1920, height: 1080, fontFamily: 'Inter, system-ui, sans-serif', color: '#f8fafc' }}>
        {/* Left: AI Template Studio */}
        <div style={{ position: 'absolute', left: 90, top: 68, width: 1170 }}>
          <div style={{ display: 'inline-flex', padding: '8px 18px', borderRadius: 999, background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(129,140,248,0.4)', color: '#c7d2fe', fontSize: 15, fontWeight: 800, letterSpacing: '0.08em' }}>
            5-SECOND AI TEMPLATE STUDIO
          </div>
          <div style={{ marginTop: 14, fontSize: 50, fontWeight: 900, letterSpacing: '-0.03em' }}>
            Watch a Meta-Ready Template Build Live.
          </div>

          <div style={{ marginTop: 30, background: 'rgba(15,20,30,0.92)', borderRadius: 24, border: '1.5px solid rgba(148,163,184,0.18)', padding: 32, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#a5b4fc', letterSpacing: '0.09em' }}>STEP 1 · TYPE ONE SENTENCE</div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <div style={{ flex: 1, padding: '18px 22px', borderRadius: 14, background: '#080c14', border: '2px solid #6366f1', fontSize: 21, color: '#fff', minHeight: 64 }}>
                {typedText}
                {typedChars < promptFull.length && frame % 12 < 6 ? <span style={{ color: '#818cf8' }}>|</span> : null}
              </div>
              <div
                style={{
                  padding: '18px 28px',
                  borderRadius: 14,
                  background: clickedGen ? '#10b981' : 'linear-gradient(135deg,#6366f1,#4f46e5)',
                  fontSize: 18,
                  fontWeight: 800,
                  color: '#fff',
                  transform: `scale(${frame >= 120 && frame <= 126 ? 0.93 : 1})`,
                }}
              >
                {generated ? '✓ Built in 1.2s' : clickedGen ? 'Generating...' : '✨ Generate'}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, fontSize: 14, fontWeight: 700 }}>
              <span style={{ padding: '7px 14px', borderRadius: 10, background: '#111827', border: '1px solid #334155', color: '#cbd5e1' }}>English · Hinglish · Hindi</span>
              <span style={{ padding: '7px 14px', borderRadius: 10, background: 'rgba(16,185,129,0.16)', border: '1px solid rgba(16,185,129,0.4)', color: '#6ee7b7' }}>COPY_CODE: SAVE25</span>
              <span style={{ padding: '7px 14px', borderRadius: 10, background: 'rgba(99,102,241,0.16)', border: '1px solid rgba(99,102,241,0.4)', color: '#c7d2fe' }}>Compliance Score: 96%</span>
            </div>

            {/* Generated Result Card */}
            <div
              style={{
                borderRadius: 18,
                background: '#0a0f1a',
                border: generated ? '1.5px solid #10b981' : '1px dashed #334155',
                padding: 24,
                opacity: generated ? resSpring : 0.35,
                transform: `translateY(${generated ? (1 - resSpring) * 20 : 0}px)`,
              }}
            >
              {generated ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <span style={{ fontFamily: 'monospace', fontSize: 16, color: '#34d399', fontWeight: 800 }}>festive_gate_lights_mark · MARKETING</span>
                    <span style={{ padding: '4px 12px', borderRadius: 99, background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', fontSize: 12, fontWeight: 800 }}>META v27.0 VALIDATED ✓</span>
                  </div>
                  <div style={{ fontSize: 18, color: '#e2e8f0', lineHeight: 1.65 }}>
                    <strong>Header:</strong> Special Festive Offer Just for You<br />
                    <strong>Body:</strong> Hi {'{{1}}'}! Unlock <strong>{'{{2}}'}</strong> on architectural outdoor gate lights using code <strong>SAVE25</strong>.<br />
                    <strong>Buttons:</strong> [↩ Interested] &nbsp; [📋 COPY_CODE: SAVE25] &nbsp; [↗ Claim Offer]
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 17, color: '#64748b' }}>Click Generate to build variables, opt-out footer &amp; coupon buttons...</div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Live iPhone 16 Pro Receiving Message */}
        <div style={{ position: 'absolute', right: 115, top: 135, width: 410, height: 810, borderRadius: 56, background: '#0b141a', border: '10px solid #1e293b', boxShadow: '0 40px 100px rgba(0,0,0,0.7)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ width: 124, height: 30, background: '#000', borderRadius: 20, position: 'absolute', top: 14, left: '50%', transform: 'translateX(-50%)', zIndex: 10 }} />
          <div style={{ background: '#1f2c34', padding: '58px 22px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 18 }}>FC</div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 800 }}>Your Brand ✓</div>
              <div style={{ fontSize: 12, color: '#34d399', fontWeight: 600 }}>Official Business Account</div>
            </div>
          </div>
          <div style={{ flex: 1, padding: '24px 18px', background: 'radial-gradient(#1f2c34 1px,transparent 1px)', backgroundSize: '14px 14px' }}>
            {frame >= 215 ? (
              <div
                style={{
                  background: '#1f2c34',
                  borderRadius: 18,
                  borderTopLeftRadius: 4,
                  padding: '16px 18px',
                  fontSize: 15,
                  lineHeight: 1.55,
                  color: '#e2e8f0',
                  opacity: msgSpring,
                  transform: `translateY(${(1 - msgSpring) * 32}px) scale(${0.92 + 0.08 * msgSpring})`,
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 16, color: '#fff', marginBottom: 8 }}>Special Festive Offer Just for You</div>
                <div>Hi <strong>Rahul</strong>! Unlock <strong>Flat 25% OFF</strong> on architectural outdoor gate lights using code <strong>SAVE25</strong>.</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 10 }}>Reply STOP to opt out</div>
                <div style={{ textAlign: 'right', fontSize: 11, color: '#38bdf8', marginTop: 4 }}>12:04 PM ✓✓</div>
                <div style={{ marginTop: 10, background: copiedCoupon ? 'rgba(16,185,129,0.25)' : 'rgba(56,189,248,0.14)', border: copiedCoupon ? '1.5px solid #10b981' : '1px solid rgba(56,189,248,0.35)', borderRadius: 10, padding: 10, textAlign: 'center', fontSize: 14, fontWeight: 800, color: copiedCoupon ? '#6ee7b7' : '#38bdf8' }}>
                  {copiedCoupon ? '✓ Copied SAVE25 to Clipboard!' : '📋 Copy code: SAVE25'}
                </div>
                <div style={{ marginTop: 8, background: 'rgba(56,189,248,0.14)', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 10, padding: 10, textAlign: 'center', fontSize: 14, fontWeight: 800, color: '#38bdf8' }}>
                  ↗ Claim Offer Now
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', marginTop: 180, color: '#64748b', fontSize: 15 }}>Waiting for live template preview...</div>
            )}
          </div>
        </div>
      </div>
      <LiveCursor x={curX} y={curY} clickAt={[121, 310]} />
    </LiveCam25D>
  );
};

// ============================================================================
// SCENE 5 & 6: LIVE 5-STAGE BROADCAST FUNNEL + 1-CLICK SMART RETARGET (490 frames)
// ============================================================================
export const LiveSceneFunnelAndRetarget: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const keys: CamKey[] = [
    { frame: 0, cx: 520, cy: 420, zoom: 1.48, rotX: 14, rotY: -9, rotZ: -0.7, persp: 1380 },
    { frame: 135, cx: 1380, cy: 420, zoom: 1.46, rotX: 11, rotY: 9, rotZ: 0.7, persp: 1400 },
    { frame: 235, cx: 960, cy: 520, zoom: 1.06, rotX: 5, rotY: 0, rotZ: 0, persp: 1520 },
    { frame: 315, cx: 610, cy: 650, zoom: 1.56, rotX: 13, rotY: -8, rotZ: -0.6, persp: 1360 },
    { frame: 410, cx: 1260, cy: 650, zoom: 1.46, rotX: 10, rotY: 7, rotZ: 0.5, persp: 1400 },
    { frame: 485, cx: 960, cy: 550, zoom: 1.03, rotX: 3, rotY: 0, rotZ: 0, persp: 1560 },
  ];

  const fp = clamp01((frame - 18) / 145);
  const easeFp = 1 - Math.pow(1 - fp, 3);
  const sent = Math.round(10000 * easeFp);
  const deliv = Math.round(9840 * clamp01((frame - 35) / 135));
  const read = Math.round(8120 * clamp01((frame - 55) / 135));
  const replied = Math.round(1940 * clamp01((frame - 75) / 135));
  const failed = Math.round(160 * clamp01((frame - 85) / 110));

  const retargetClicked = frame >= 335;
  const toastSpring = spring({ frame: frame - 342, fps, config: { damping: 14, stiffness: 140 } });

  const curX = interpolate(frame, [0, 240, 333, 420], [1500, 1100, 560, 620], { extrapolateRight: 'clamp' });
  const curY = interpolate(frame, [0, 240, 333, 420], [820, 740, 668, 700], { extrapolateRight: 'clamp' });

  const stats = [
    { label: 'Sent', val: sent.toLocaleString(), sub: '100% dispatched', pct: 100 * easeFp, color: '#059669', bar: '#10b981' },
    { label: 'Delivered ✓✓', val: deliv.toLocaleString(), sub: '98.4% reach', pct: 98.4 * clamp01((frame - 35) / 135), color: '#0d9488', bar: '#14b8a6' },
    { label: 'Read ✓✓', val: read.toLocaleString(), sub: '81.2% open rate', pct: 81.2 * clamp01((frame - 55) / 135), color: '#0284c7', bar: '#0ea5e9' },
    { label: 'Replied', val: replied.toLocaleString(), sub: '19.4% conversion', pct: 19.4 * clamp01((frame - 75) / 135), color: '#4f46e5', bar: '#6366f1' },
    { label: 'Failed', val: failed.toLocaleString(), sub: '1.6% retryable', pct: 12 * clamp01((frame - 85) / 110), color: '#e11d48', bar: '#f43f5e' },
  ];

  return (
    <LiveCam25D
      keys={keys}
      bg="radial-gradient(circle at 75% 20%, rgba(129,140,248,0.14), transparent 46%), linear-gradient(160deg, #ffffff 0%, #f5f7ff 55%, #eef2ff 100%)"
    >
      <div style={{ padding: '68px 104px', fontFamily: 'Inter, system-ui, sans-serif', color: '#090d16' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ display: 'inline-flex', padding: '8px 18px', borderRadius: 999, background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.38)', color: '#047857', fontSize: 15, fontWeight: 800, letterSpacing: '0.08em' }}>
              LIVE 5-STAGE BROADCAST FUNNEL &amp; RETARGETING
            </div>
            <div style={{ marginTop: 14, fontSize: 54, fontWeight: 900, letterSpacing: '-0.03em' }}>
              Track Every Tick. Retarget in 1 Click.
            </div>
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: '#059669' }}>Festive Dealer Campaign · LIVE</div>
        </div>

        <div style={{ marginTop: 36, background: '#fff', borderRadius: 26, border: '1.5px solid rgba(15,23,42,0.09)', boxShadow: '0 30px 80px rgba(15,23,42,0.11)', padding: 40, display: 'flex', flexDirection: 'column', gap: 32 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 22 }}>
            {stats.map((s) => (
              <div key={s.label} style={{ borderRadius: 20, background: '#f8fafc', border: '1.5px solid #e2e8f0', padding: 26, textAlign: 'center' }}>
                <div style={{ fontSize: 48, fontWeight: 900, color: s.color }}>{s.val}</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', marginTop: 6 }}>{s.label}</div>
                <div style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>{s.sub}</div>
                <div style={{ height: 10, borderRadius: 99, background: '#e2e8f0', marginTop: 16, overflow: 'hidden' }}>
                  <div style={{ width: `${s.pct}%`, height: '100%', background: s.bar }} />
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1.5px solid #e2e8f0', paddingTop: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ fontSize: 15, fontWeight: 800, color: '#475569', letterSpacing: '0.06em' }}>1-CLICK SMART RETARGET:</span>
              <span
                style={{
                  padding: '15px 24px',
                  borderRadius: 14,
                  background: retargetClicked ? '#0284c7' : '#e0f2fe',
                  border: '2px solid #0284c7',
                  color: retargetClicked ? '#ffffff' : '#0369a1',
                  fontSize: 17,
                  fontWeight: 800,
                  transform: `scale(${frame >= 333 && frame <= 339 ? 0.93 : 1})`,
                }}
              >
                🎯 Read, No Reply (6,180)
              </span>
              <span style={{ padding: '14px 22px', borderRadius: 14, background: '#fef3c7', border: '1.5px solid #d97706', color: '#b45309', fontSize: 16, fontWeight: 700 }}>
                Delivered, Unread (1,720)
              </span>
              <span style={{ padding: '14px 22px', borderRadius: 14, background: '#e0e7ff', border: '1.5px solid #4f46e5', color: '#4338ca', fontSize: 16, fontWeight: 700 }}>
                Replied VIPs (1,940)
              </span>
            </div>

            <div
              style={{
                padding: '15px 24px',
                borderRadius: 14,
                background: '#059669',
                color: '#fff',
                fontSize: 17,
                fontWeight: 800,
                opacity: retargetClicked ? toastSpring : 0,
                transform: `translateY(${retargetClicked ? (1 - toastSpring) * 18 : 18}px)`,
                boxShadow: '0 14px 36px rgba(5,150,105,0.35)',
              }}
            >
              ✓ Retarget Launched for 6,180 Leads!
            </div>
          </div>
        </div>
      </div>
      <LiveCursor x={curX} y={curY} clickAt={[335]} dark />
    </LiveCam25D>
  );
};

// ============================================================================
// SCENE 7: LIVE VISUAL DRAG-AND-DROP FLOW BUILDER + SIGNAL PULSE (330 frames)
// ============================================================================
export const LiveSceneFlowBuilder: React.FC = () => {
  const frame = useCurrentFrame();

  const keys: CamKey[] = [
    { frame: 0, cx: 680, cy: 520, zoom: 1.38, rotX: 14, rotY: -10, rotZ: -0.8, persp: 1380 },
    { frame: 130, cx: 1120, cy: 460, zoom: 1.36, rotX: 11, rotY: 8, rotZ: 0.6, persp: 1420 },
    { frame: 245, cx: 960, cy: 540, zoom: 1.03, rotX: 4, rotY: 0, rotZ: 0, persp: 1550 },
    { frame: 325, cx: 960, cy: 540, zoom: 1.01, rotX: 2, rotY: 0, rotZ: 0, persp: 1600 },
  ];

  // Cursor drags Node 3 (Auto-Tag CRM) from palette (x=720, y=540) up to (x=975, y=135) between frames 20..95!
  const dragT = interpolate(frame, [20, 95], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.25, 0.85, 0.25, 1),
  });
  const n3X = lerp(740, 975, dragT);
  const n3Y = lerp(520, 135, dragT);
  const isDragging = frame >= 20 && frame <= 95;

  // Bezier wires draw live after node drops!
  const p1 = clamp01((frame - 8) / 35);
  const p2 = clamp01((frame - 98) / 40);
  const p3 = clamp01((frame - 115) / 40);
  const p4 = clamp01((frame - 140) / 38);

  // Live glowing execution pulse travels Trigger → Buttons → Auto-Tag → Rate Sheet (frames 185..310)
  const pulseP = clamp01((frame - 185) / 115);
  const pulseX = lerp(355, 1460, pulseP);
  const pulseY = pulseP < 0.35 ? 360 : lerp(360, 200, clamp01((pulseP - 0.35) / 0.35));
  const runsCount = frame >= 295 ? 143 : 142;

  const curX = frame <= 95 ? n3X + 130 : interpolate(frame, [95, 180], [n3X + 130, 1520], { extrapolateRight: 'clamp' });
  const curY = frame <= 95 ? n3Y + 45 : interpolate(frame, [95, 180], [n3Y + 45, 760], { extrapolateRight: 'clamp' });

  const nodeBox = (border: string, activeGlow: boolean): React.CSSProperties => ({
    position: 'absolute',
    width: 295,
    borderRadius: 18,
    padding: '18px 20px',
    background: 'rgba(15, 22, 34, 0.96)',
    border: `2px solid ${activeGlow ? '#34d399' : border}`,
    boxShadow: activeGlow ? '0 0 38px rgba(16,185,129,0.55), 0 22px 50px rgba(0,0,0,0.5)' : '0 22px 50px rgba(0,0,0,0.5)',
  });

  return (
    <LiveCam25D
      keys={keys}
      bg="#080c12"
    >
      <div style={{ width: 1920, height: 1080, backgroundImage: 'radial-gradient(#1e293b 1.5px, transparent 1.5px)', backgroundSize: '28px 28px', padding: '50px 84px', fontFamily: 'Inter, system-ui, sans-serif', color: '#f8fafc' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ display: 'inline-flex', padding: '8px 18px', borderRadius: 999, background: 'rgba(16,185,129,0.16)', border: '1px solid rgba(52,211,153,0.42)', color: '#6ee7b7', fontSize: 15, fontWeight: 800, letterSpacing: '0.08em' }}>
              VISUAL DRAG-AND-DROP CHATBOT FLOW BUILDER
            </div>
            <div style={{ marginTop: 10, fontSize: 48, fontWeight: 900, letterSpacing: '-0.03em' }}>
              Drag Nodes. Connect Wires. Automate 24/7.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <span style={{ padding: '10px 18px', borderRadius: 12, background: '#111827', border: '1px solid #334155', fontSize: 16, fontWeight: 800, color: '#cbd5e1' }}>
              Live Runs: <span style={{ color: '#34d399' }}>{runsCount}</span>
            </span>
            <span style={{ padding: '10px 20px', borderRadius: 999, background: 'rgba(16,185,129,0.2)', border: '1px solid #10b981', color: '#6ee7b7', fontSize: 15, fontWeight: 800 }}>
              ● LIVE ON WEBHOOK
            </span>
          </div>
        </div>

        <div style={{ position: 'relative', marginTop: 28, height: 790, borderRadius: 26, border: '1px solid rgba(148,163,184,0.16)', background: 'rgba(8,12,18,0.68)', overflow: 'hidden' }}>
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            <path d="M 360 360 C 420 360, 420 360, 485 360" fill="none" stroke="#10b981" strokeWidth="4.5" strokeDasharray="200" strokeDashoffset={200 * (1 - p1)} />
            <path d="M 795 335 C 890 335, 880 200, 975 200" fill="none" stroke="#10b981" strokeWidth="4.5" strokeDasharray="340" strokeDashoffset={340 * (1 - p2)} />
            <path d="M 795 395 C 890 395, 880 555, 975 555" fill="none" stroke="#6366f1" strokeWidth="4.5" strokeDasharray="340" strokeDashoffset={340 * (1 - p3)} />
            <path d="M 1270 200 C 1325 200, 1335 200, 1390 200" fill="none" stroke="#10b981" strokeWidth="4.5" strokeDasharray="200" strokeDashoffset={200 * (1 - p4)} />
            {frame >= 185 ? (
              <circle cx={pulseX} cy={pulseY} r="10" fill="#34d399" />
            ) : null}
          </svg>

          {/* Node 1: Trigger */}
          <div style={{ ...nodeBox('rgba(16,185,129,0.55)', frame >= 185 && frame <= 220), left: 65, top: 285 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 18 }}>⚡ Keyword Trigger</strong>
              <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', fontWeight: 800 }}>TRIGGER</span>
            </div>
            <div style={{ marginTop: 10, fontSize: 15, color: '#94a3b8' }}>Matches: <code style={{ color: '#6ee7b7' }}>hi, price, quote</code></div>
          </div>

          {/* Node 2: Interactive Buttons */}
          <div style={{ ...nodeBox('rgba(99,102,241,0.6)', frame >= 215 && frame <= 250), left: 485, top: 250, width: 310 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 18 }}>🔀 Qualify Buyer Type</strong>
              <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'rgba(99,102,241,0.2)', color: '#c7d2fe', fontWeight: 800 }}>BUTTONS</span>
            </div>
            <div style={{ marginTop: 10, fontSize: 14, color: '#cbd5e1' }}>"Wholesale B2B or Retail Order?"</div>
            <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
              <span style={{ padding: '5px 10px', borderRadius: 8, background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', fontSize: 13, fontWeight: 700 }}>Wholesale B2B</span>
              <span style={{ padding: '5px 10px', borderRadius: 8, background: 'rgba(99,102,241,0.2)', color: '#c7d2fe', fontSize: 13, fontWeight: 700 }}>Talk to Human</span>
            </div>
          </div>

          {/* Node 3: DRAGGED INTO PLACE LIVE! */}
          <div style={{ ...nodeBox('rgba(245,158,11,0.6)', isDragging || (frame >= 248 && frame <= 282)), left: n3X, top: n3Y, transform: isDragging ? 'scale(1.06) rotate(-1.5deg)' : 'scale(1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 18 }}>🏷️ Auto-Tag CRM</strong>
              <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'rgba(245,158,11,0.2)', color: '#fcd34d', fontWeight: 800 }}>TAG</span>
            </div>
            <div style={{ marginTop: 10, fontSize: 15, color: '#fde68a', fontWeight: 700 }}>Apply Tag: #B2B-Priority</div>
          </div>

          {/* Node 4: Send Rate Sheet */}
          <div style={{ ...nodeBox('rgba(56,189,248,0.55)', frame >= 280), left: 1390, top: 135, width: 300 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 18 }}>📩 Send Rate Sheet</strong>
              <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'rgba(56,189,248,0.2)', color: '#7dd3fc', fontWeight: 800 }}>MESSAGE</span>
            </div>
            <div style={{ marginTop: 10, fontSize: 14, color: '#cbd5e1' }}>"Tagged Priority Dealer! Sending wholesale PDF..."</div>
          </div>

          {/* Node 5: AI Handoff */}
          <div style={{ ...nodeBox('rgba(20,184,166,0.55)', false), left: 975, top: 490 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 18 }}>🤖 AI / Team Handoff</strong>
              <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'rgba(20,184,166,0.2)', color: '#5eead4', fontWeight: 800 }}>HANDOFF</span>
            </div>
            <div style={{ marginTop: 10, fontSize: 14, color: '#cbd5e1' }}>Routes directly to 3-Column Team Inbox.</div>
          </div>
        </div>
      </div>
      <LiveCursor x={curX} y={curY} clickAt={[20, 95]} />
    </LiveCam25D>
  );
};

// ============================================================================
// SCENE 8: LIVE 3-COLUMN TEAM INBOX + AI HANDOFF + /PRICING REPLY (335 frames)
// ============================================================================
export const LiveSceneTeamInbox: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const keys: CamKey[] = [
    { frame: 0, cx: 920, cy: 480, zoom: 1.38, rotX: 12, rotY: -8, rotZ: -0.6, persp: 1400 },
    { frame: 130, cx: 1420, cy: 620, zoom: 1.44, rotX: 11, rotY: 9, rotZ: 0.6, persp: 1400 },
    { frame: 245, cx: 960, cy: 540, zoom: 1.03, rotX: 4, rotY: 0, rotZ: 0, persp: 1550 },
    { frame: 330, cx: 960, cy: 540, zoom: 1.01, rotX: 2, rotY: 0, rotZ: 0, persp: 1600 },
  ];

  const aiReplied = frame >= 60;
  const humanMode = frame >= 128;
  const clickedPricing = frame >= 198;
  const sentReply = frame >= 242;
  const msg2Spring = spring({ frame: frame - 60, fps, config: { damping: 14, stiffness: 135 } });
  const msg3Spring = spring({ frame: frame - 242, fps, config: { damping: 14, stiffness: 135 } });

  const curX = interpolate(frame, [0, 125, 196, 240, 300], [820, 1255, 1525, 1340, 1460], { extrapolateRight: 'clamp' });
  const curY = interpolate(frame, [0, 125, 196, 240, 300], [420, 238, 862, 945, 760], { extrapolateRight: 'clamp' });

  return (
    <LiveCam25D
      keys={keys}
      bg="radial-gradient(circle at 20% 20%, rgba(99,102,241,0.16), transparent 46%), #070a10"
    >
      <div style={{ padding: '46px 84px', fontFamily: 'Inter, system-ui, sans-serif', color: '#f8fafc' }}>
        <div style={{ display: 'inline-flex', padding: '8px 18px', borderRadius: 999, background: 'rgba(16,185,129,0.16)', border: '1px solid rgba(52,211,153,0.4)', color: '#6ee7b7', fontSize: 15, fontWeight: 800, letterSpacing: '0.08em' }}>
          3-COLUMN LIVE TEAM INBOX &amp; CRM INSPECTOR
        </div>
        <div style={{ marginTop: 10, fontSize: 46, fontWeight: 900, letterSpacing: '-0.03em' }}>
          AI Replies Instantly. Take Over in 1 Click.
        </div>

        <div style={{ marginTop: 24, height: 830, borderRadius: 24, background: 'rgba(15,20,30,0.92)', border: '1.5px solid rgba(148,163,184,0.16)', display: 'grid', gridTemplateColumns: '350px 1fr 390px', overflow: 'hidden' }}>
          {/* Col 1 */}
          <div style={{ borderRight: '1px solid #1e293b', padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Inbox (142)</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 12, fontWeight: 700 }}>
              <span style={{ padding: '5px 10px', borderRadius: 8, background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', border: '1px solid #10b981' }}>24h Open</span>
              <span style={{ padding: '5px 10px', borderRadius: 8, background: '#111827', color: '#94a3b8' }}>AI</span>
              <span style={{ padding: '5px 10px', borderRadius: 8, background: '#111827', color: '#94a3b8' }}>Human</span>
            </div>
            <div style={{ padding: 14, borderRadius: 14, background: 'rgba(16,185,129,0.12)', borderLeft: '3px solid #10b981' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 15 }}><span>Aarav Enterprises</span><span style={{ color: '#34d399' }}>●</span></div>
              <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>"Need 200 pcs bulk quote for Delhi"</div>
            </div>
            <div style={{ padding: 14, borderRadius: 14, background: '#0d131f' }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Meera Studio</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>"Coupon SAVE25 worked!"</div>
            </div>
          </div>

          {/* Col 2 */}
          <div style={{ borderRight: '1px solid #1e293b', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #1e293b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>Aarav Enterprises <span style={{ marginLeft: 8, padding: '3px 10px', borderRadius: 99, background: 'rgba(16,185,129,0.18)', color: '#6ee7b7', fontSize: 12 }}>24h Free Window</span></div>
                <div style={{ fontSize: 13, color: '#94a3b8', fontFamily: 'monospace' }}>+91 98765 43210</div>
              </div>
              <div style={{ padding: '9px 16px', borderRadius: 10, background: humanMode ? 'rgba(245,158,11,0.22)' : 'rgba(99,102,241,0.2)', border: `1.5px solid ${humanMode ? '#f59e0b' : '#818cf8'}`, color: humanMode ? '#fcd34d' : '#c7d2fe', fontSize: 13, fontWeight: 800 }}>
                {humanMode ? '👤 Human Takeover Active' : '🤖 AI Active (Intervene)'}
              </div>
            </div>
            <div style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column', gap: 16, background: '#080c12' }}>
              <div style={{ alignSelf: 'flex-start', maxWidth: '78%', padding: '14px 18px', borderRadius: 16, background: '#1e293b', fontSize: 16 }}>
                Hi, we need 200 outdoor pillar lights for a hotel project in Delhi. Can you share wholesale pricing?
              </div>
              {!aiReplied ? (
                <div style={{ alignSelf: 'flex-end', padding: '10px 18px', borderRadius: 16, background: '#064e3b', fontSize: 15, color: '#6ee7b7' }}>
                  🤖 AI Bot typing{'.'.repeat((Math.floor(frame / 8) % 3) + 1)}
                </div>
              ) : (
                <div style={{ alignSelf: 'flex-end', maxWidth: '78%', padding: '14px 18px', borderRadius: 16, background: '#065f46', fontSize: 16, opacity: msg2Spring, transform: `translateY(${(1 - msg2Spring) * 18}px)` }}>
                  Hello Aarav! Tagged as Priority B2B. Connecting our wholesale manager now! ✓✓
                </div>
              )}
              {sentReply ? (
                <div style={{ alignSelf: 'flex-end', maxWidth: '80%', padding: '14px 18px', borderRadius: 16, background: '#047857', fontSize: 16, opacity: msg3Spring, transform: `translateY(${(1 - msg3Spring) * 18}px)` }}>
                  Hi! Here is our bulk dealer slab for 200+ units — 28% off MRP with free Delhi dispatch! ✓✓
                </div>
              ) : null}
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid #1e293b', display: 'flex', gap: 12 }}>
              <div style={{ flex: 1, padding: '12px 16px', borderRadius: 12, background: '#0a0e16', border: '1.5px solid #334155', fontSize: 15, color: clickedPricing && !sentReply ? '#6ee7b7' : '#64748b' }}>
                {clickedPricing && !sentReply ? '/pricing → Bulk 28% dealer slab + free Delhi dispatch!' : 'Type reply or click /pricing...'}
              </div>
              <div style={{ padding: '12px 24px', borderRadius: 12, background: '#10b981', color: '#052e16', fontWeight: 800, fontSize: 15 }}>Send</div>
            </div>
          </div>

          {/* Col 3: CRM Inspector */}
          <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16, background: '#0b1019' }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: '#c7d2fe' }}>🏷️ CRM Profile Inspector</div>
            <div style={{ padding: 14, borderRadius: 12, background: '#111827', border: '1px solid #1e293b' }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 800 }}>CRM TAGS</div>
              <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ padding: '4px 10px', borderRadius: 8, background: 'rgba(16,185,129,0.18)', color: '#6ee7b7', fontSize: 13, fontWeight: 700 }}>B2B-Priority</span>
                <span style={{ padding: '4px 10px', borderRadius: 8, background: 'rgba(99,102,241,0.18)', color: '#c7d2fe', fontSize: 13, fontWeight: 700 }}>Delhi-Hotel</span>
                {sentReply ? (
                  <span style={{ padding: '4px 10px', borderRadius: 8, background: 'rgba(245,158,11,0.2)', color: '#fcd34d', fontSize: 13, fontWeight: 700 }}>Quote-Sent ✓</span>
                ) : null}
              </div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, background: '#111827', border: '1px solid #1e293b', flex: 1 }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 800 }}>INTERNAL TEAM NOTES</div>
              <div style={{ marginTop: 8, fontSize: 14, color: '#cbd5e1', lineHeight: 1.6 }}>
                High-value B2B buyer. Requested 200 pcs IP65 gate lights. Approved 28% dealer slab.
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 800, marginBottom: 8 }}>CANNED QUICK REPLIES</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ padding: '7px 14px', borderRadius: 8, background: clickedPricing ? '#10b981' : '#111827', border: '1.5px solid #10b981', color: clickedPricing ? '#052e16' : '#6ee7b7', fontFamily: 'monospace', fontSize: 13, fontWeight: 800 }}>/pricing</span>
                <span style={{ padding: '7px 12px', borderRadius: 8, background: '#111827', border: '1px solid #334155', color: '#94a3b8', fontFamily: 'monospace', fontSize: 13 }}>/demo</span>
                <span style={{ padding: '7px 12px', borderRadius: 8, background: '#111827', border: '1px solid #334155', color: '#94a3b8', fontFamily: 'monospace', fontSize: 13 }}>/dispatch</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <LiveCursor x={curX} y={curY} clickAt={[127, 198, 241]} />
    </LiveCam25D>
  );
};

// ============================================================================
// SCENE 9: LIVE 15 WHATSAPP MCP TOOLS EXECUTION (280 frames)
// ============================================================================
export const LiveSceneMcpExec: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const keys: CamKey[] = [
    { frame: 0, cx: 960, cy: 540, zoom: 1.18, rotX: 10, rotY: -6, rotZ: -0.5, persp: 1450 },
    { frame: 130, cx: 960, cy: 540, zoom: 1.05, rotX: 4, rotY: 4, rotZ: 0.3, persp: 1550 },
    { frame: 275, cx: 960, cy: 540, zoom: 1.01, rotX: 0, rotY: 0, rotZ: 0, persp: 1600 },
  ];

  const showPalette = frame >= 36;
  const cmdFull = '@flowcrisp check WhatsApp health, retarget read_no_reply & activate Lead Flow';
  const typed = cmdFull.slice(0, Math.floor(cmdFull.length * clamp01((frame - 44) / 76)));
  const palSpring = spring({ frame: frame - 36, fps, config: { damping: 15, stiffness: 135 } });

  const tools = [
    { name: 'flowcrisp_wa_account_health', out: 'GREEN · Tier 100K/24h · 99.4%', start: 126, done: 156, color: '#34d399' },
    { name: 'flowcrisp_wa_retarget_campaign', out: 'Queued 6,180 read_no_reply leads', start: 152, done: 186, color: '#38bdf8' },
    { name: 'flowcrisp_wa_manage_flows', out: 'Lead Qualification Flow → LIVE', start: 180, done: 214, color: '#c084fc' },
  ];

  return (
    <LiveCam25D
      keys={keys}
      bg="radial-gradient(circle at 50% 30%, rgba(168,85,247,0.20), transparent 52%), #070a10"
    >
      <div style={{ width: 1920, height: 1080, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter, system-ui, sans-serif', color: '#f8fafc' }}>
        {!showPalette ? (
          <div style={{ display: 'flex', gap: 28, transform: `scale(${frame >= 18 && frame <= 26 ? 0.9 : 1})` }}>
            <div style={{ width: 140, height: 140, borderRadius: 30, background: 'linear-gradient(180deg,#27272a,#18181b)', border: '2px solid #52525b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 58, fontWeight: 900, boxShadow: '0 22px 50px rgba(0,0,0,0.65)' }}>⌘</div>
            <div style={{ width: 140, height: 140, borderRadius: 30, background: 'linear-gradient(180deg,#27272a,#18181b)', border: '2px solid #52525b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 58, fontWeight: 900, boxShadow: '0 22px 50px rgba(0,0,0,0.65)' }}>K</div>
          </div>
        ) : (
          <div style={{ width: 1420, opacity: palSpring, transform: `scale(${0.92 + 0.08 * palSpring})` }}>
            <div style={{ textAlign: 'center', marginBottom: 28 }}>
              <div style={{ display: 'inline-flex', padding: '8px 18px', borderRadius: 999, background: 'rgba(192,132,252,0.16)', border: '1px solid rgba(192,132,252,0.42)', color: '#e9d5ff', fontSize: 15, fontWeight: 800, letterSpacing: '0.08em' }}>
                15 DEDICATED WHATSAPP MCP TOOLS · /API/MCP
              </div>
              <div style={{ marginTop: 14, fontSize: 52, fontWeight: 900, letterSpacing: '-0.03em' }}>
                Let Claude, ChatGPT &amp; Cursor Run Your Campaigns.
              </div>
            </div>

            <div style={{ background: 'rgba(15,20,30,0.94)', borderRadius: 26, border: '1.5px solid rgba(129,140,248,0.45)', padding: 36, boxShadow: '0 36px 100px rgba(0,0,0,0.65)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, paddingBottom: 24, borderBottom: '1px solid #1e293b' }}>
                <span style={{ padding: '8px 16px', borderRadius: 10, background: 'linear-gradient(135deg,#6366f1,#a855f7)', fontWeight: 900, fontSize: 15 }}>MCP</span>
                <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'monospace', color: '#fff' }}>
                  {typed}
                  {typed.length < cmdFull.length ? <span style={{ color: '#c084fc' }}>_</span> : null}
                </div>
              </div>

              <div style={{ marginTop: 26, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
                {tools.map((tl) => {
                  const started = frame >= tl.start;
                  const finished = frame >= tl.done;
                  return (
                    <div
                      key={tl.name}
                      style={{
                        padding: 22,
                        borderRadius: 16,
                        background: '#0b111d',
                        border: `1.5px solid ${finished ? tl.color : '#1e293b'}`,
                        opacity: started ? 1 : 0.25,
                        transform: `translateY(${started ? 0 : 12}px)`,
                      }}
                    >
                      <div style={{ fontFamily: 'monospace', fontSize: 15, fontWeight: 800, color: finished ? tl.color : '#94a3b8' }}>
                        {tl.name} {finished ? '✓ 200 OK' : started ? '⟳' : ''}
                      </div>
                      <div style={{ fontSize: 15, color: '#cbd5e1', marginTop: 10 }}>
                        {finished ? tl.out : started ? 'Executing live tool call...' : 'Queued'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </LiveCam25D>
  );
};
