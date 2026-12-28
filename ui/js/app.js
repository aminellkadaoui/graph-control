/* Graph Control panel. The drawing code below is Fast Workflow Pro's Graph tab, unchanged. */
var gcMode='speed', gcPresetMode='speed', gcPresets=[], GC_MW=34, GC_MH=22, moves=[], off={}, scope='all', clip=null, working=false;
var GC_DEFS=[{i:75,o:75,n:'جراف الجبل'},{i:100,o:35.5,n:'الدخول'},{i:33,o:33},{i:80,o:20},{i:20,o:80},{i:10,o:60},{i:60,o:10},{i:90,o:10},{i:85,o:85}];
var MSG={ comp:'افتح Composition أول', layer:'حدد Layer فيه Keyframes', keys:'المحدد ما فيه حركة بـ Keyframes', project:'افتح مشروع أول', sequence:'افتح Sequence أول', clip:'حدد مقطع في الـ Timeline',
  none:'اختر حركة وحدة على الأقل', playhead:'حط المؤشر بين كيفريمين', hold:'الكيفريمات Hold، ما فيها حركة أعدلها', path:'مسار الـ Position معقد، ما لمسته عشان ما يتغير', keep:'ما قدرت أحافظ على باقي الحركة، فما غيرت شي',
  curve:'الـ Graph ما طلع دقيق، فما غيرت شي', helper:'ما انفتح الملف المساعد، وما تغير شي', refused:'البرنامج رفض التعديل، وما تغير شي', busy:'لحظة، لسا أطبّق', host:'افتح البلجن من داخل Premiere أو After Effects' };

function gcEl(id){ return document.getElementById(id); }
function gcClamp(v,lo,hi){ return Math.max(lo,Math.min(hi,parseFloat(v)||0)); }
function gcBez(t,a,b,c,d){ var m=1-t; return m*m*m*a+3*m*m*t*b+3*m*t*t*c+t*t*t*d; }
function gcResize(){
    var cvs=gcEl('gc-canvas'); if(!cvs) return;
    var r=cvs.getBoundingClientRect(), dpr=window.devicePixelRatio||1;
    if(r.width===0){ setTimeout(gcResize,60); return; }
    cvs.width=r.width*dpr; cvs.height=r.height*dpr;
    cvs.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
    gcDraw();
}
function gcAcc(a){
    var v = '0 161 255';
    try { v = (getComputedStyle(document.documentElement).getPropertyValue('--fx-accent') || v).trim() || v; } catch(e) {}
    var c = v.split(/[\s,]+/).slice(0, 3).join(',');
    return a == null ? 'rgb(' + c + ')' : 'rgba(' + c + ',' + a + ')';
}
function gcDraw(){
    var cvs=gcEl('gc-canvas'); if(!cvs) return;
    var ctx=cvs.getContext('2d');
    var w=cvs.getBoundingClientRect().width, h=cvs.getBoundingClientRect().height, pad=10;
    ctx.clearRect(0,0,w,h); ctx.fillStyle='#1D1D1D'; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#272727'; ctx.lineWidth=.5;
    var i;
    for(i=0;i<=4;i++){ var y=pad+(h-2*pad)*i/4; ctx.beginPath(); ctx.moveTo(pad,y); ctx.lineTo(w-pad,y); ctx.stroke(); }
    for(i=0;i<=4;i++){ var x=pad+(w-2*pad)*i/4; ctx.beginPath(); ctx.moveTo(x,pad); ctx.lineTo(x,h-pad); ctx.stroke(); }
    var inN=Math.max(0,Math.min(1,(parseFloat(gcEl('gc-nI').value)||0)/100));
    var outN=Math.max(0,Math.min(1,(parseFloat(gcEl('gc-nO').value)||0)/100));
    var sx=pad, ex=w-pad, by=h-pad, ty=pad;
    function dot(x,y,r,c){ ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
    if(gcMode==='speed'){
        // True speed-vs-TIME graph (like AE): value bezier X=time, Y=value; speed=dY/dX plotted at X.
        var pt = gcSpeedCurve(inN, outN, 240);
        var X = pt.X, S = pt.S, maxS = pt.maxS, N = pt.N;
        function SX(i){ return sx + (ex-sx)*X[i]; }
        function SY(i){ return by - (by-ty)*(S[i]/maxS)*0.9; }
        ctx.beginPath(); ctx.moveTo(SX(0), by);
        for(i=0;i<=N;i++) ctx.lineTo(SX(i), SY(i));
        ctx.lineTo(SX(N), by); ctx.closePath();
        var g=ctx.createLinearGradient(0,ty,0,by); g.addColorStop(0,gcAcc(.10)); g.addColorStop(1,gcAcc(0)); ctx.fillStyle=g; ctx.fill();
        ctx.beginPath(); for(i=0;i<=N;i++){ i===0?ctx.moveTo(SX(i),SY(i)):ctx.lineTo(SX(i),SY(i)); }
        ctx.strokeStyle=gcAcc(); ctx.lineWidth=1.8; ctx.stroke();
        dot(SX(0),SY(0),3,gcAcc()); dot(SX(N),SY(N),3,gcAcc());
    } else {
        ctx.setLineDash([2,2]); ctx.strokeStyle='#282828'; ctx.lineWidth=.8; ctx.beginPath(); ctx.moveTo(sx,by); ctx.lineTo(ex,ty); ctx.stroke(); ctx.setLineDash([]);
        var c1x=sx+(ex-sx)*outN, c1y=by, c2x=ex-(ex-sx)*inN, c2y=ty;
        ctx.beginPath(); ctx.moveTo(sx,by); ctx.bezierCurveTo(c1x,c1y,c2x,c2y,ex,ty); ctx.strokeStyle=gcAcc(); ctx.lineWidth=1.8; ctx.stroke();
        dot(sx,by,3,gcAcc()); dot(ex,ty,3,gcAcc()); dot(c1x,c1y,2,gcAcc(.4)); dot(c2x,c2y,2,gcAcc(.4));
    }
}
function gcDrawMini(canvas,outN,inN,mode){
    var c=canvas.getContext('2d'), w=GC_MW, h=GC_MH, p=3; c.setTransform(2,0,0,2,0,0); c.clearRect(0,0,w,h); c.fillStyle='#1A1A1A'; c.fillRect(0,0,w,h);
    var sx=p, sy=h-p, ex=w-p, ey=p, i, x, y;
    if (mode==='value'){
        // value (ease) S-curve — clearer/distinct between presets
        var c1x=sx+(ex-sx)*outN, c1y=sy, c2x=ex-(ex-sx)*inN, c2y=ey;
        c.beginPath(); c.moveTo(sx,sy); c.bezierCurveTo(c1x,c1y,c2x,c2y,ex,ey);
        c.strokeStyle=gcAcc(); c.lineWidth=1.3; c.stroke();
    } else {
        var pt=gcSpeedCurve(inN, outN, 160), X=pt.X, S=pt.S, maxS=pt.maxS, N=pt.N;
        // filled area + line for a richer, AE-like speed preview
        c.beginPath(); c.moveTo(sx,sy);
        for(i=0;i<=N;i++){ c.lineTo(sx+(ex-sx)*X[i], sy-(sy-ey)*(S[i]/maxS)*.92); }
        c.lineTo(ex,sy); c.closePath(); c.fillStyle=gcAcc(.16); c.fill();
        c.beginPath();
        for(i=0;i<=N;i++){ x=sx+(ex-sx)*X[i]; y=sy-(sy-ey)*(S[i]/maxS)*.92; i===0?c.moveTo(x,y):c.lineTo(x,y); }
        c.strokeStyle=gcAcc(); c.lineWidth=1.3; c.stroke();
    }
}
function gcSpeedCurve(inN, outN, N){
    var cp1x=outN, cp2x=1-inN, X=[], Y=[], S=[], i;
    for(i=0;i<=N;i++){ var t=i/N; X[i]=gcBez(t,0,cp1x,cp2x,1); Y[i]=gcBez(t,0,0,1,1); }
    for(i=0;i<=N;i++){
        var a=Math.max(0,i-1), b=Math.min(N,i+1);
        var dx=X[b]-X[a], dy=Y[b]-Y[a];
        S[i] = (Math.abs(dx)>1e-6) ? Math.abs(dy/dx) : 0;
    }
    var maxS=0; for(i=0;i<=N;i++) if(S[i]>maxS) maxS=S[i]; if(maxS<1e-4) maxS=1;
    return { X:X, S:S, maxS:maxS, N:N };
}

function status(t,bad){ var s=gcEl('gc-status'); s.textContent=t; s.dir='rtl'; s.className='gc-status'+(bad?' err':''); }
function fail(r){ status(MSG[r&&r.err]||'صار خطأ، وما تغير شي',1); }
function pair(){ return { i:gcClamp(gcEl('gc-nI').value,0,100), o:gcClamp(gcEl('gc-nO').value,0,100) }; }
function show(i,o){ i=Math.round(i*10)/10; o=Math.round(o*10)/10; gcEl('gc-nI').value=i; gcEl('gc-sI').value=i; gcEl('gc-nO').value=o; gcEl('gc-sO').value=o; gcDraw(); }
function label(p){ return 'In '+p.i+'% · Out '+p.o+'%'; }

function renderMoves(r){
    var box=gcEl('gc-moves'); box.innerHTML=''; moves=(r&&r.ok)?r.moves:[]; gcEl('gc-clip').textContent=moves.length?moves[0].layer:'';
    if(!moves.length){ var e=document.createElement('div'); e.className='gc-empty'; e.dir='rtl'; e.textContent=MSG[r&&r.err]||MSG.fail||'ما قدرت أقرأ التحديد'; box.appendChild(e); }
    moves.forEach(function(m){
        var l=document.createElement('label'), c=document.createElement('input'), s=document.createElement('span'), b=document.createElement('b'); l.className='gc-move'; c.type='checkbox'; c.checked=!off[m.name];
        s.textContent=m.name; b.textContent=m.picked?m.picked+'/'+m.keys:m.keys; c.addEventListener('change',function(){ off[m.name]=!c.checked; }); l.appendChild(c); l.appendChild(s); l.appendChild(b); box.appendChild(l);
    });
    gcEl('gc-scope').classList.toggle('hidden', HOST.app!=='pr' || !moves.some(function(m){ return m.keys>2; }));
}
var reading=null;
function refresh(){ if(working) return Promise.resolve(null); if(!reading) reading=HOST.read().then(function(r){ reading=null; if(!(r&&r.err==='busy')) renderMoves(r); return r; }); return reading; }
function apply(p,done){
    if(working) return; status('');
    refresh().then(function(r){
        if(!r||!r.ok){ fail(r); return; }
        var ids=moves.filter(function(m){ return !off[m.name]; }).map(function(m){ return m.id; }); if(!ids.length){ fail({err:'none'}); return; }
        working=true;
        HOST.apply({ in:Math.max(p.i,.1), out:Math.max(p.o,.1), ids:ids, scope:gcEl('gc-scope').classList.contains('hidden')?'all':scope }).then(function(x){
            working=false; if(!x||!x.ok){ fail(x); return; }
            if(x.after!==x.before) status('تغير عدد الـ Keyframes من '+x.before+' إلى '+x.after,1);
            else status((done||'تم')+' · \u2066'+x.after+' Keyframes\u2069 قبل وبعد'+(x.holds?' · تركت الـ Hold مثل ما هو':''));
        });
    });
}

function bindPair(sl,nu,osl,onu){
    function ap(v,both){ v=gcClamp(v,0,100); sl.value=v; nu.value=v; if(both){ osl.value=v; onu.value=v; } gcDraw(); }
    var linked=false; sl.addEventListener('pointerdown',function(e){ linked=e.shiftKey; }); sl.addEventListener('pointermove',function(e){ linked=e.shiftKey; });
    sl.addEventListener('input',function(){ ap(sl.value,linked); }); nu.addEventListener('change',function(){ ap(nu.value); });
    nu.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); ap(nu.value,e.shiftKey); nu.blur(); } });
}
// drag on the graph: left half = Out, right half = In (Shift = both)
function bindCanvas(){
    var c=gcEl('gc-canvas'), side=null;
    function mv(e){ if(!side) return; var r=c.getBoundingClientRect(), x=gcClamp((e.clientX-r.left-10)/(r.width-20),0,1), v=Math.round((side==='o'?x:1-x)*100), p=pair(); show(side==='i'||e.shiftKey?v:p.i, side==='o'||e.shiftKey?v:p.o); }
    c.addEventListener('pointerdown',function(e){ var r=c.getBoundingClientRect(), x=(e.clientX-r.left-10)/(r.width-20), p=pair(), dO=Math.abs(x-p.o/100), dI=Math.abs(x-(1-p.i/100)); side=Math.abs(dO-dI)<.04?(x<.5?'o':'i'):(dO<dI?'o':'i'); c.setPointerCapture(e.pointerId); mv(e); });
    c.addEventListener('pointermove',mv); c.addEventListener('pointerup',function(){ side=null; }); c.addEventListener('pointercancel',function(){ side=null; });
}
function saveP(){ HOST.save({ presets:gcPresets, mode:gcPresetMode }); }
function loadP(){ gcPresets=GC_DEFS.slice(); renderP(); HOST.load().then(function(s){ if(!s) return; if(s.presets&&s.presets.length) gcPresets=s.presets; if(s.mode==='value') gcPresetMode='value'; renderP(); }); }
function renderP(){
    var c=gcEl('gc-presets'); c.innerHTML=''; gcEl('gc-pmode').textContent=gcPresetMode==='speed'?'Speed':'Value';
    gcPresets.forEach(function(p,idx){
        var el=document.createElement('div'), mc=document.createElement('canvas'); el.className='gc-preset'; el.title=(p.n?p.n+' · ':'')+label(p); mc.width=GC_MW*2; mc.height=GC_MH*2; mc.style.width=GC_MW+'px'; mc.style.height=GC_MH+'px'; gcDrawMini(mc,p.o/100,p.i/100,gcPresetMode); el.appendChild(mc);
        if(idx){ var del=document.createElement('button'); del.className='gc-preset-del'; del.textContent='✕'; del.addEventListener('click',function(e){ e.stopPropagation(); gcPresets.splice(idx,1); saveP(); renderP(); }); el.appendChild(del); }
        el.addEventListener('click',function(){ show(p.i,p.o); apply(p,p.n||label(p)); }); c.appendChild(el);
    });
}
function tab(m){ gcMode=m; gcEl('gc-tab-spd').classList.toggle('active',m==='speed'); gcEl('gc-tab-val').classList.toggle('active',m==='value'); gcDraw(); }
(function(){
    var sI=gcEl('gc-sI'),nI=gcEl('gc-nI'),sO=gcEl('gc-sO'),nO=gcEl('gc-nO'), buf=null; bindPair(sI,nI,sO,nO); bindPair(sO,nO,sI,nI); bindCanvas(); loadP(); gcResize();
    function first(r){ for(var k=0;k<moves.length;k++) if(!off[moves[k].name]) return moves[k]; return null; }
    gcEl('gc-apply').addEventListener('click',function(){ var p=pair(); apply(p,label(p)); });
    gcEl('gc-reverse').addEventListener('click',function(){ var p=pair(); show(p.o,p.i); apply({i:p.o,o:p.i},'انعكس'); });
    gcEl('gc-ref').addEventListener('click',function(){ refresh().then(function(r){ var m=r&&r.ok&&first(); if(!m){ fail(r&&r.ok?{err:'none'}:r); return; } show(m.in,m.out); status(m.linear?m.name+' الحين Linear':label(pair())); }); });
    gcEl('gc-copy').addEventListener('click',function(){ refresh().then(function(r){ var m=r&&r.ok&&first(); if(!m){ fail(r&&r.ok?{err:'none'}:r); return; } show(m.in,m.out); buf=pair(); status('انتسخ · '+label(buf)); }); });
    gcEl('gc-paste').addEventListener('click',function(){ if(!buf){ status('انسخ Graph أول',1); return; } show(buf.i,buf.o); apply(buf,'التصق'); });
    gcEl('gc-tab-spd').addEventListener('click',function(){ tab('speed'); }); gcEl('gc-tab-val').addEventListener('click',function(){ tab('value'); });
    gcEl('gc-save').addEventListener('click',function(){ var p=pair(); gcPresets.push(p); saveP(); renderP(); status('انحفظ · '+label(p)); });
    gcEl('gc-pmode').addEventListener('click',function(){ gcPresetMode=gcPresetMode==='speed'?'value':'speed'; saveP(); renderP(); });
    gcEl('gc-scope').addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; scope=b.dataset.scope; [].forEach.call(this.children,function(x){ x.classList.toggle('active',x===b); }); });
    window.addEventListener('resize',gcResize); if(window.FWP_THEME) FWP_THEME.onChange(function(){ gcDraw(); renderP(); });
    document.documentElement.addEventListener('mouseenter',refresh); window.addEventListener('focus',refresh); refresh();   // no timers: it looks at the selection only when the mouse comes in
})();
