"""
Builds the Starlit gift template from the original "Five Months of Us" page.

Every personal detail (names, dates, letters, photos, reasons, the question...)
is replaced by values read from `window.STARLIT`, which the server injects per
order. The relationship length is computed live from the start date, so the
page says "3 weeks", "8 months" or "2 years" and keeps growing.

Usage: python3 scripts/starlit/build-template.py <original.html>
Writes src/lib/starlit/template.ts
"""
import json, os, re, sys

src = open(sys.argv[1], encoding="utf-8").read()
out_ts = os.path.join(os.path.dirname(__file__), "..", "..", "src", "lib", "starlit", "template.ts")


def rep(old, new, count=1):
    global src
    n = src.count(old)
    if n != count:
        raise SystemExit(f"expected {count} x {old[:70]!r}, found {n}")
    src = src.replace(old, new)


# ── head ──────────────────────────────────────────────────────────────
# three.js is served from our own /starlit/vendor (no third-party CDN at view time)
rep("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js", "/starlit/vendor/three@0.160.0/build/three.module.js")
rep("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/", "/starlit/vendor/three@0.160.0/examples/jsm/")
src = re.sub(r'<meta name="claude:search"[^>]*>\n?', "", src)
rep("<title>Five Months of Us</title>", "<title>__TITLE__</title>\n__META__")

# ── static text that JS fills in from the config ─────────────────────
rep('<header id="top"><b>Five months of us</b>', '<header id="top"><b id="tb">of us</b>')
rep('<p class="g-top">For you</p>', '<p class="g-top" id="gtop">For you</p>')
rep('<p class="h-date rv">1 August 2026 to 1 January 2027</p>', '<p class="h-date rv" id="hdate"></p>')
rep('<h1 id="ht">Five months <i>of us</i></h1>', '<h1 id="ht"></h1>')
rep('<p class="h-sub rv">you &amp; me</p>', '<p class="h-sub rv" id="hsub">you &amp; me</p>')
rep('<h2 class="split">Five months, <i>counted</i></h2>', '<h2 class="split" id="h-count"></h2>')
rep('<p class="lead rv">Every second since the first of August. It is still running while you read this.</p>',
    '<p class="lead rv" id="l-count"></p>')
rep('''<ul class="facts rv">
   <li><b>153</b>days by midnight on 1 January</li>
   <li><b>1</b>favourite person</li>
   <li><b>∞</b>still to go</li>
  </ul>''', '<ul class="facts rv" id="facts"></ul>')
rep('<h2 class="split">Five months, <i>five moons</i></h2>', '<h2 class="split" id="h-moons"></h2>')
rep('<p class="lead rv">One card for every month, waxing all the way to a full moon in December. Tap a card to turn it over.</p>',
    '<p class="lead rv" id="l-moons"></p>')
rep('<h2 class="split">Five months, <i>on film</i></h2>', '<h2 class="split" id="h-film"></h2>')
rep('<h2 class="split" id="askq">Will you be my <i>first kiss of 2027?</i></h2>', '<h2 class="split" id="askq"></h2>')
rep('<p class="lab rv">The last page of 2026</p>', '<p class="lab rv" id="finlab"></p>')
rep('<h2 class="split" id="fint">Happy New Year. <i>Happy five months.</i></h2>', '<h2 class="split" id="fint"></h2>')
rep('''<p class="note rv" id="fnote">Leave this open at 11:59 pm on New Year's Eve and it counts down to midnight with you.</p>''',
    '<p class="note rv" id="fnote">Press the button and count down with me.</p>')
rep('<footer>Made for you, for the first night of 2027.<span id="kc"></span></footer>',
    '<footer><span id="ftx"></span><span id="kc"></span><a id="madeby" href="/" target="_blank" rel="noopener">Made with Starlit ✦ make one for your person</a></footer>')
rep('<p class="lsig">me</p>', '<p class="lsig" id="lsig">me</p>')
rep('<img id="timg" src="img/sky.jpg" alt="" decoding="async">', '<img id="timg" src="" alt="" decoding="async">')

# ── config block: replaces the hard-coded dates ──────────────────────
rep("const NY=new Date(2027,0,1),START=new Date(2026,7,1);", r'''const C=window.STARLIT||{};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const START=(()=>{const d=new Date((C.start||'2026-01-01')+'T00:00:00');return isNaN(d)?new Date():d})();
const NY=C.moment?new Date(C.moment):null;
const TO=(C.to||'you').trim(),FROM=(C.from||'me').trim(),KEY='stl-'+(C.key||'demo');
const NUMW=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const NW=n=>n<=20?NUMW[n]:String(n),CAP=s=>s.charAt(0).toUpperCase()+s.slice(1);
const DUR=(()=>{const now=new Date(),days=Math.max(0,Math.floor((now-START)/864e5));let mo=(now.getFullYear()-START.getFullYear())*12+now.getMonth()-START.getMonth();if(now.getDate()<START.getDate())mo--;
 if(mo>=24)return{n:Math.floor(mo/12),u:'year',days};if(mo>=2)return{n:mo,u:'month',days};if(days>=14)return{n:Math.floor(days/7),u:'week',days};return{n:Math.max(1,days),u:'day',days}})();
const UNITS=DUR.u+(DUR.n===1?'':'s'),LABEL=CAP(NW(DUR.n))+' '+UNITS,label=LABEL.toLowerCase();
const FMT=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
const INIT=((TO[0]||'Y')+'&'+(FROM[0]||'M')).toUpperCase();
const OCC=C.occasion==='proposal'?'proposal':'valentine';''')

# fill static text before the word-splitters run
rep("const pad=n=>String(n).padStart(2,'0');", r'''const pad=n=>String(n).padStart(2,'0');
{const set=(s,h)=>{const e=D.querySelector(s);if(e)e.innerHTML=h};
 set('#tb',esc(LABEL)+' of us');set('#gtop','For '+esc(TO));set('#hdate',esc(FMT(START))+' to today');set('#ht',esc(LABEL)+' <i>of us</i>');set('#hsub',esc(TO)+' &amp; '+esc(FROM));
 set('#h-count',esc(LABEL)+', <i>counted</i>');set('#l-count','Every second since '+esc(FMT(START))+'. It is still running while you read this.');
 set('#facts',`<li><b>${DUR.days}</b>days and counting</li><li><b>1</b>favourite person</li><li><b>∞</b>still to go</li>`);
 set('#h-film',esc(LABEL)+', <i>on film</i>');
 const q=(C.question||(OCC==='proposal'?'Will you marry me?':'Will you be my Valentine?')).trim(),qw=q.split(' ');
 set('#askq',qw.length>2?esc(qw.slice(0,-2).join(' '))+' <i>'+esc(qw.slice(-2).join(' '))+'</i>':'<i>'+esc(q)+'</i>');
 set('#finlab',esc(C.finaleLabel||'One last thing'));
 set('#fint',esc(C.finale||(OCC==='proposal'?'Here is to forever.':'Happy Valentine’s Day.'))+' <i>Happy '+esc(label)+'.</i>');
 set('#ftx','Made for '+esc(TO)+', by '+esc(FROM)+'.');set('#lsig',esc(FROM));
 const ti=D.querySelector('#timg');if(ti)ti.src=C.sky||(C.photos&&C.photos[0]&&C.photos[0].src)||'';
 const mb=D.querySelector('#madeby');if(mb){if(C.brandUrl)mb.href=C.brandUrl;if(C.hideBadge)mb.remove()}}''')
rep("h.setAttribute('aria-label','Five months of us')", "h.setAttribute('aria-label',LABEL+' of us')")

# ── letter ────────────────────────────────────────────────────────────
src = re.sub(r"const LETTER=\[.*?\];",
             r"""const LETTER=(C.letter&&C.letter.length?C.letter:['Hey you,',`${CAP(label)} ago you were someone I was just getting to know. Now you are the first person I want to tell everything to.`,'Thank you for the laughs, the patience and all the late-night calls.','I can’t wait to see what comes next, with you in it.']).filter(Boolean);""",
             src, count=1, flags=re.S)
rep("s.className='sig';s.textContent='me';", "s.className='sig';s.textContent=FROM;")

# ── header clock ─────────────────────────────────────────────────────
rep("const r=NY-now;let t;if(r>0){const q=Math.floor(r/1000);t=`${Math.floor(q/86400)}d ${pad(Math.floor(q/3600)%24)}:${pad(Math.floor(q/60)%60)}:${pad(q%60)} to 2027`}else t=`Happy 2027 · ${d} days of us`;$('#tcd').textContent=t}",
    "const r=NY?NY-now:0;let t;if(r>0){const q=Math.floor(r/1000);t=`${Math.floor(q/86400)}d ${pad(Math.floor(q/3600)%24)}:${pad(Math.floor(q/60)%60)}:${pad(q%60)} to ${C.momentLabel||'our moment'}`}else t=`${d} days of us`;$('#tcd').textContent=t}")

# ── marquees ─────────────────────────────────────────────────────────
rep("'Five months of us ✦ 153 days ✦ and counting ✦ every one of them, you ✦ '", "`${LABEL} of us ✦ ${DUR.days} days ✦ and counting ✦ every one of them, you ✦ `")
rep("'Almost midnight ✦ 2027 ✦ you and me ✦ one last question ✦ '", "`${TO} ✦ ${FROM} ✦ you and me ✦ one last question ✦ `")
rep("el.innerHTML=[0,1,2,3].map(i=>`<span class=\"${i%2?'o':''}\">${p}</span>`)", "el.innerHTML=[0,1,2,3].map(i=>`<span class=\"${i%2?'o':''}\">${esc(p)}</span>`)")

# ── moon cards: one per period, captions from the order ─────────────
src = re.sub(r"const MONTHS=\[\[.*?\]\];", r"""const MONTHS=(()=>{const n=Math.max(1,Math.min(12,DUR.n)),step=DUR.u==='year'?12:1,hues=[345,22,280,205,330,40,190,300,10,260,120,355],
 DEF=['Where it started. Neither of us knew yet.','Conversations that went on way too late.','When it stopped feeling new and started feeling right.','Comfortable. Silly. Us.','The best one yet.','More inside jokes than I can count.','You, every single day.','Still my favourite person.','Plans, and more plans.','Every day a little more.','Home, but a person.','Here, and still choosing you.'];
 const out=[];for(let i=0;i<n;i++){let nm;if(DUR.u==='month'||DUR.u==='year'){const d=new Date(START.getFullYear(),START.getMonth()+i*step,1);nm=DUR.u==='year'?String(d.getFullYear()):d.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}else nm=CAP(DUR.u)+' '+(i+1);
  out.push([nm,(C.moments&&C.moments[i])||DEF[i%DEF.length],(i+1)/n,hues[i%hues.length]])}return out})();
{const n=MONTHS.length,el=D.querySelector('#h-moons'),ll=D.querySelector('#l-moons');if(el)el.innerHTML=esc(CAP(NW(n))+' '+DUR.u+(n===1?'':'s'))+', <i>'+esc(NW(n))+' moon'+(n===1?'':'s')+'</i>';
 if(ll)ll.textContent=`One card for every ${DUR.u}, waxing all the way to a full moon. Tap a card to turn it over.`}""", src, count=1, flags=re.S)
rep('aria-label="Month ${i+1}, ${m}. Turn the card over"', 'aria-label="${esc(CAP(DUR.u))} ${i+1}, ${esc(m)}. Turn the card over"')
rep('<span class="cm">${m} 2026</span>', '<span class="cm">${esc(m)}</span>')
rep('<span class="cbm">${m}</span><span class="cbt">${t}</span><span class="cbn">Month ${i+1} of five</span>',
    '<span class="cbm">${esc(m)}</span><span class="cbt">${esc(t)}</span><span class="cbn">${esc(CAP(DUR.u))} ${i+1} of ${esc(NW(MONTHS.length))}</span>')

# ── reasons, letters, coupons ────────────────────────────────────────
src = re.sub(r"const REASONS=\[.*?\];", r"""const REASONS=(()=>{const D0=['The way you laugh at your own jokes before you finish them.','You make ordinary days feel like plans.','How you remember the tiny things I say.','Your good-morning texts.','You are the calmest place I know.','Your voice at the end of a long day.','You make me want to be a bit better.','All our inside jokes, already.','The way you look at me when you think I am not looking.','You chose me, and you keep choosing me.','Even our boring days are my favourite days.','Because the future has you in it.'];
 return D0.map((d,i)=>(C.reasons&&C.reasons[i]&&C.reasons[i].trim())||d)})();""", src, count=1, flags=re.S)
src = re.sub(r"const OPEN=\[\['you miss me'.*?\]\]\];", r"""const OPEN=(()=>{const D0=[['you miss me',['Close your eyes for a second. That warm, slightly annoying feeling is me, missing you right back.','Text me “now” and I will call you, whatever I am doing.']],['you can’t sleep',['Forget counting sheep. Count the things we still haven’t done together. You will be asleep long before you run out.','And if you are still awake, I am probably thinking about you too.']],['you’ve had a bad day',['Whatever happened today does not get to decide who you are. You are kind and clever and a lot stronger than you think.','Drink some water, get under a blanket, and let me spoil you tomorrow.']],['you need a laugh',['Picture me trying to dance. Now picture me trying to look cool while doing it.','Yes, it is exactly as bad as you think. You are smiling now, so my work here is done.']]];
 return D0.map((d,i)=>{const o=C.open&&C.open[i];return o&&o[0]&&o[1]&&o[1].length?[o[0],o[1]]:d})})();""", src, count=1, flags=re.S)
rep('<span class="el">Open when ${t}</span>', '<span class="el">Open when ${esc(t)}</span>')
src = re.sub(r"const CPN=\[\['Breakfast in bed'.*?\]\];", r"""const CPN=(()=>{const D0=[['Breakfast in bed','Any morning you like. Coffee exactly the way you take it.'],['A day where you’re always right','Every argument, every restaurant choice. Valid for 24 hours.'],['One surprise date','I plan all of it. You just show up.']];
 return D0.map((d,i)=>{const o=C.coupons&&C.coupons[i];return o&&o[0]?[o[0],o[1]||'']:d})})();""", src, count=1, flags=re.S)
rep('<small>Coupon ${i+1} of 3</small><b>${t}</b><span>${s}</span>', '<small>Coupon ${i+1} of 3</small><b>${esc(t)}</b><span>${esc(s)}</span>')

# ── photos: up to six, padded for the 3D film (it always has 6 frames) ─
src = re.sub(r"const PHOTOS=\[\['img/p1.jpg'.*?\]\];", r"""const REAL=(C.photos||[]).filter(p=>p&&p.src).slice(0,6).map((p,i)=>[p.src,(p.label||'').trim()||['The start','Us','Again','Always','Favourite','Forever'][i],(p.caption||'').trim()||'One of ours.']);
const PHOTOS=REAL.concat(['Us','Soon','Next','More','Ours','Still'].slice(REAL.length).map(l=>['',l,''])).slice(0,6);""", src, count=1, flags=re.S)
rep("fstrip.innerHTML=PHOTOS.map(([s,m],i)=>`<button class=\"ff\" data-i=\"${i}\" aria-label=\"${m}. Open the photo\"><img src=\"${s}\" alt=\"\" decoding=\"async\"><span>${m} · Lily 400</span></button>`).join('');",
    "fstrip.innerHTML=REAL.map(([s,m],i)=>`<button class=\"ff\" data-i=\"${i}\" aria-label=\"${esc(m)}. Open the photo\"><img src=\"${esc(s)}\" alt=\"\" decoding=\"async\"><span>${esc(m)} · Lily 400</span></button>`).join('');if(!REAL.length)D.querySelector('#s-film').style.display='none';")
rep("function showPhoto(i,dev){pIdx=(i+PHOTOS.length)%PHOTOS.length;const[s,m,l]=PHOTOS[pIdx];", "function showPhoto(i,dev){if(!REAL.length)return;pIdx=(i+REAL.length)%REAL.length;const[s,m,l]=REAL[pIdx];")
rep("if(k>=1&&k<=PHOTOS.length){openPhoto(k-1);return}", "if(k>=1&&k<=REAL.length){openPhoto(k-1);return}")
rep("'The next roll is called 2027.'", "'The next roll is ours to shoot.'")
rep("const FIM=PHOTOS.map(p=>{const im=new Image();im.decoding='async';im.src=p[0];return im});",
    "const FIM=PHOTOS.map(p=>{const im=new Image();im.decoding='async';im.crossOrigin='anonymous';if(p[0])im.src=p[0];return im});")
rep("x.fillText('Five months',px+pw/2,py+ph*.47)", "x.fillText(LABEL,px+pw/2,py+ph*.47)")
rep("spaced(x,'2027 ✦',px+pw/2,py+ph*.66,TS*.01,'c')", "spaced(x,'OURS ✦',px+pw/2,py+ph*.66,TS*.01,'c')")

# ── song ─────────────────────────────────────────────────────────────
rep("'all','of','2027','hand'", "'all','of','forever','hand'")
rep("'stay with me all of 2027'", "'stay with me forever'")

# ── the question + finale ────────────────────────────────────────────
rep("q.innerHTML='I knew it. <i>See you at midnight.</i>';", "q.innerHTML=esc(C.yesLine||'I knew it.')+' <i>'+(OCC==='proposal'?'Forever starts now.':'Happy Valentine’s Day.')+'</i>';")
rep("anote.textContent='Best answer. Keep scrolling for the countdown.'", "anote.textContent='Best answer. Keep scrolling for one last thing.'")
rep("flab.textContent='The first page of 2027'", "flab.textContent=OCC==='proposal'?'The first page of forever':'Our next chapter'")
rep("$('#fnote').textContent='Here is to 2027. Still you, every time.'", "$('#fnote').textContent='Here is to us. Still you, every time.'")
rep("else if(!played){const rem=NY-Date.now();", "else if(!played&&NY){const rem=NY-Date.now();")

# ── shapes drawn in particles ────────────────────────────────────────
rep("five(){return textShape('5',", "five(){return textShape(String(DUR.n),")
rep("y2026(){return textShape('2026',", "y2026(){return textShape(INIT,")
rep("y2027(){return textShape('2027',", "y2027(){return textShape(OCC==='proposal'?'YES':'♥',")
rep("const WORDS=['my person','five months','late-night calls','your laugh','inside jokes','good mornings','2027','us'];",
    "const WORDS=['my person',label,'late-night calls','your laugh','inside jokes','good mornings','forever','us'];")

# ── per-gift storage keys (all gifts share one origin) ───────────────
src = src.replace("'fmu-kisses'", "KEY+'-kisses'").replace("'fmu-song'", "KEY+'-song'")
if "fmu-" in src:
    raise SystemExit("unreplaced fmu- key")

# the made-by badge in the footer
rep("</style>\n</head>", "#madeby{display:block;margin-top:14px;font-size:12px;letter-spacing:.08em;color:#ffc4d6;opacity:.75;text-decoration:none}#madeby:hover{opacity:1}\n</style>\n</head>")

for leftover in ["2027", "2026", "Five months", "five months"]:
    hits = [m.start() for m in re.finditer(re.escape(leftover), src)]
    print(f"leftover {leftover!r}: {len(hits)}")

os.makedirs(os.path.dirname(out_ts), exist_ok=True)
with open(out_ts, "w", encoding="utf-8") as f:
    f.write("// Generated by scripts/starlit/build-template.py — do not edit by hand.\n")
    f.write("// The gift page; personal content comes from window.STARLIT at runtime.\n")
    f.write("export const STARLIT_TEMPLATE: string = " + json.dumps(src, ensure_ascii=False) + ";\n")
print("wrote", out_ts, len(src), "chars")
