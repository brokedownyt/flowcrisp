"""Sound mix + captions + final MP4.  usage: finish.py <picture.mp4> <out.mp4> <fonts dir>   (picture '-' = only out.wav; fonts '-' = the picture already has the studio captions)"""
import subprocess,sys,pathlib,re
R=pathlib.Path(__file__).resolve().parent.parent;A=R/'audio';S=A/'sfx_v2';pic,out,fonts=sys.argv[1:4];DUR=51.3
VO=[(f'l{i+1}',t) for i,t in enumerate([.15,8.55,15.70,23.22,29.60,41.68])]
# (sound, start, gain, pan -1..1, [length]). Start = moment of the hit minus the lead-in of the sound
FX=[('draw',0,.9,.1,2.4),('ghungroo',3.55,.40,-.3),('whoosh_soft',4.15,.32,.3),('whoosh_soft',5.35,.30,-.3),('ghungroo',9.69,.30,-.3),
('whoosh_soft',10.6,.40,0),('riser',11.15,.35,0),('whoosh_big',12.45,.42,0),('gold_hit',12.95,.42,0),('cheer',13.05,.38,0),('gold_hit',14.05,.30,0),
('whoosh_big',15.15,.45,0),('ghungroo',16.55,.35,.2),('gold_hit',18.18,.48,0),('gold_hit',18.60,.30,-.5),('gold_hit',18.98,.30,.5),('coins',19.34,.6,0),('whoosh_soft',20.0,.35,0),('ghungroo',20.38,.35,.3),('cheer',21.75,.36,0),
('whoosh_soft',22.7,.65,-.4),('bubble',23.6,.42,.1),('ghungroo',24.54,.45,0),('whoosh_soft',26.1,.30,.2),('mystery',27.1,.40,0),('gold_hit',28.88,.34,0),('coins',28.95,.25,.2),
('whoosh_big',29.1,.45,0),('whoosh_soft',31.6,.35,-.2),('draw',32.62,.8,-.1,.75),('board',33.26,.6,-.2),('whoosh_soft',34.3,.35,.3),('draw',34.80,.8,0,.75),('board',35.44,.6,.2),('riser',35.25,.45,0),('mystery',36.95,.75,0),('whoosh_soft',39.5,.32,.4),('ghungroo',40.02,.38,.3),
('whoosh_big',41.08,.45,0),('tap',43.52,.9,0),('typing',47.18,.9,0),('tap',48.69,1.0,0),('gold_hit',48.75,.4,0),('firework',48.95,.55,-.3),('cheer',49.0,.5,0),('firework',49.55,.45,.4),('firework',50.25,.35,-.2)]
def meas(p):  # integrated loudness and true peak of a file
    t=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(p),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary:')[1]
    return float(re.search(r'I:\s+(-?[\d.]+|-inf)',t)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',t)[1])
lufs=lambda p,x:f'volume={x-meas(p)[0]:.2f}dB'; peak=lambda p,x:f'volume={x-meas(p)[1]:.2f}dB'   # plain gains: the punch of every sound stays
c=['ffmpeg','-y','-v','error','-i',str(S/'bgm_51s.mp3'),'-stream_loop','-1','-i',str(S/'ambience.mp3')];f=[]
fmt='aresample=48000,aformat=channel_layouts=stereo'
for k,(n,t) in enumerate(VO):
    c+=['-i',str(A/f'kanika_vo/{n}.mp3')]; d=int(t*1000); f.append(f'[{k+2}:a]{fmt},{lufs(A/f'kanika_vo/{n}.mp3',-17)},adelay={d}|{d}[v{k}]')
for k,(n,t,g,p,*L) in enumerate(FX):
    c+=['-i',str(S/f'{n}.mp3')]; d=int(t*1000); l,r=g*min(1,1-p),g*min(1,1+p); f.append(f'[{k+2+len(VO)}:a]{fmt},{peak(S/f'{n}.mp3',-3)},{f'atrim=0:{L[0]},afade=t=out:st={L[0]-.12:.2f}:d=0.12,' if L else ''}pan=stereo|c0={l:.3f}*c0|c1={r:.3f}*c1,adelay={d}|{d}[x{k}]')
f.append(''.join(f'[v{k}]' for k in range(len(VO)))+f'amix={len(VO)}:normalize=0,highpass=f=85,equalizer=f=250:t=q:w=1.2:g=-1.5,equalizer=f=3400:t=q:w=1:g=2,acompressor=threshold=0.125:ratio=2.5:attack=8:release=120:makeup=1.3,apad,atrim=0:{DUR},asplit=3[vo][k1][k2]')
f.append(''.join(f'[x{k}]' for k in range(len(FX)))+f'amix={len(FX)}:normalize=0,apad,atrim=0:{DUR},asplit[xd][xw]')
f.append('[xw]highpass=f=300,aecho=.8:.5:60|110:.22|.14,volume=.35[xr];[xd][xr]amix=2:normalize=0[xs];[xs][k1]sidechaincompress=threshold=.06:ratio=2:attack=10:release=180[sfx]')
f.append(f'[0:a]{fmt},{lufs(S/'bgm_51s.mp3',-21)},equalizer=f=2500:t=q:w=1:g=-2.5,volume=1.0[m0];[m0][k2]sidechaincompress=threshold=.035:ratio=5:attack=25:release=350[m]')
f.append(f'[1:a]{fmt},volume=.10,atrim=0:{DUR}[amb]')
f.append(f'[vo][sfx][m][amb]amix=4:normalize=0,atrim=0:{DUR},afade=t=out:st={DUR-.35:.2f}:d=0.35[o]')
wav=str(pathlib.Path(out).with_suffix('.wav')); pre=wav+'.pre.wav'; subprocess.run(c+['-filter_complex',';'.join(f),'-map','[o]','-c:a','pcm_f32le',pre],check=True)
g=-14-meas(pre)[0]
for _ in range(2):   # gain to -14 LUFS, only the highest peaks are limited
    subprocess.run(['ffmpeg','-y','-v','error','-i',pre,'-af',f'volume={g:.2f}dB,aresample=192000,alimiter=limit=0.78:level=false:attack=2:release=60,aresample=48000','-c:a','pcm_s16le',wav],check=True); g+=-14-meas(wav)[0]
print('loudness, peak:',meas(wav)); pathlib.Path(pre).unlink()
if pic!='-':
    subprocess.run(['ffmpeg','-y','-v','error','-i',pic,'-i',wav,*([] if fonts=='-' else ['-vf',f"ass={A/'captions.ass'}:fontsdir={fonts}"]),'-c:v','libx264','-preset','medium','-crf','18','-maxrate','14M','-bufsize','24M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-t',str(DUR),out],check=True)
