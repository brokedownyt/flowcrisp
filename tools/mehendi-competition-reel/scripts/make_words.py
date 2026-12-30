"""Real Kanika word timings (ElevenLabs Scribe JSON per line) -> show/words.js + audio/captions.ass
usage: make_words.py <stt_dir>"""
import json,sys,re,pathlib
D=pathlib.Path(sys.argv[1]);R=pathlib.Path(__file__).resolve().parent.parent
OFF=[.15,8.55,15.70,23.22,29.60,41.68];DUR=51.3
# '|' = caption break, *word* = gold key word
T=["Assalamu Alaikum | Mehendi *Lovers!* | Agar aapko | mehendi lagana | pasand hai, | toh *Beginner* ho | ya *Professional,* | yeh mauka | bilkul *miss* | mat karna!",
"Henna Academy | by *Gulafsha* | lekar aaya hai | India ka sabse | *Exciting* | *FREE* Online | Mehendi | *Competition!*",
"Apna original | design dikhao | aur jeeto | *1st,* | *2nd,* | *3rd* | *Cash Prize* | aur *Certificate* | bilkul *FREE!*",
"Aur itna hi nahi! | *Top 5* | participants | ko milegi | Paid Henna | *Mixology* Class | mein bilkul | *FREE Seat!*",
"Dates yaad rakhna! | Registration ki | *Last Date* hai | *11 January* | aur Competition hai | *12 January* ko! | Theme *usi din* | announce hogi | aur entry sirf | *Indian* participants | ke liye hai.",
"Seats *limited* hain! | Abhi *Follow* karo | *Gulafsha* | *Henna Academy* | aur apni entry | confirm karne | ke liye | *Comment* ya *DM* | karo *JOIN!*"]
W=[];L=[];C=[]
for i,t in enumerate(T):
    st=[w for w in json.load(open(D/f'l{i+1}.json'))['words'] if w['type']=='word']
    if i==5:  # "Gul Afsha" is one word on screen
        k=next(k for k,w in enumerate(st) if w['text'].startswith('Gul')); st[k]['end']=st[k+1]['end']; del st[k+1]
    n=0
    for ch in t.split('|'):
        ws=ch.split(); a=n
        for w in ws:
            s=st[n];W.append([f'l{i+1}',w.replace('*',''),round(s['start']+OFF[i],3),round(s['end']+OFF[i],3)]);n+=1
        C.append([st[a]['start']+OFF[i],st[n-1]['end']+OFF[i],ch.strip()])
    assert n==len(st),(i,n,len(st),[s['text'] for s in st])
    ln=[w for w in W if w[0]==f'l{i+1}']
    L.append(dict(id=f'l{i+1}',t0=ln[0][2],t1=ln[-1][3],text=re.sub(r'[|*]','',t).replace('  ',' ')))
(R/'show/words.js').write_text("// words.js: measured word timings of the Kanika voice (made by scripts/make_words.py)\nexport const LINES = "+json.dumps(L,indent=1)+";\nexport const WORDS = "+json.dumps(W)+f";\nexport const PARTS = {{ hook: [0, 15.6], film: [0, {DUR}] }};\n")
ts=lambda x:f"{int(x//3600)}:{int(x//60)%60:02d}:{x%60:05.2f}"
H="""[Script Info]
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: C,Montserrat ExtraBold,92,&H00FFFFFF,&H00FFFFFF,&H00240A3C,&H80000000,0,0,0,0,100,100,0,0,1,9,4,5,60,60,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ev=[]
for k,(a,b,x) in enumerate(C):
    n=C[k+1][0] if k+1<len(C) else 1e9
    e=n if n-b<.35 else b+.2
    x=re.sub(r'\*(.+?)\*',r'{\\c&H3FD0FF&}\1{\\c&HFFFFFF&}',x)
    ev.append(f"Dialogue: 0,{ts(max(0,a-.04))},{ts(e-.04)},C,,0,0,0,,{{\\pos(540,1440)\\fscx72\\fscy72\\t(0,90,\\fscx108\\fscy108)\\t(90,170,\\fscx100\\fscy100)}}{x}")
(R/'audio/captions.ass').write_text(H+'\n'.join(ev)+'\n')
for c in C: print(f'{c[0]:.2f}-{c[1]:.2f} {c[2]}')
