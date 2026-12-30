"""Small additions to the studio engine that this show needs. usage: patch_engine.py <studio dir>  (safe to run twice)"""
import sys,pathlib
f=pathlib.Path(sys.argv[1])/'engine/cast/figure.js';s=f.read_text()
A="    else { const a = E.lidTilt * .1, xi = x - sg * .2,"
N="""    else if (def.cuteEyes) { const q = Math.min(1.08, Math.max(.35, E.open)) * (1 - .4 * E.squint), px = x + E.lookX * .05, py = ey + .01 + E.lookY * .03;   // big round friendly eyes with a glint and a lash line
      c.beginPath(); c.ellipse(px, py, .118 * es, .172 * q * es, 0, 0, TAU); c.fillStyle = OUT; c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px + .038, py + .07 * q, .040, 0, TAU); c.fill(); c.beginPath(); c.arc(px - .036, py - .062 * q, .020, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(x - sg * .13, py + .12 * q * es); c.quadraticCurveTo(x, py + .225 * q * es, x + sg * .185, py + .10 * q * es); c.lineWidth = LW * .95; c.stroke(); }
"""
if 'cuteEyes' not in s:
    assert s.count(A)==1; f.write_text(s.replace(A,N+A))
print('engine ok')
