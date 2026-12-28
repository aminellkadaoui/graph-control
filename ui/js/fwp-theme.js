/* FWP theme: light/dark modes + accent palettes, shared by every FWP panel.
   Saved in ~/Library/Application Support/fastworkflowpro/theme.json (+ localStorage fallback).
   API: FWP_THEME.get() / set({mode, accent}) / mount(el) -> renders the picker. */
(function(){
  var MODES=[{id:'dark',label:'Dark',bg:'#1d1d1d',bar:'#2d2d2d'},{id:'midnight',label:'Midnight',bg:'#0c0c0c',bar:'#1f1f1f'},
             {id:'graphite',label:'Graphite',bg:'#2c2d30',bar:'#46474c'},{id:'light',label:'Light',bg:'#f2f2f4',bar:'#ffffff'}];
  var ACCENTS=[{id:'blue',c:'#00A1FF'},{id:'violet',c:'#966EFF'},{id:'pink',c:'#EC6EA8'},{id:'orange',c:'#FF873C'},{id:'green',c:'#30C45C'},{id:'mono',c:'#C8C8C8'}];
  var DEF={mode:'dark',accent:'blue'}, fs=null, file=null, subs=[];
  try{ fs=require('fs'); var os=require('os'), path=require('path');
       file=path.join(os.homedir(),'Library','Application Support','fastworkflowpro','theme.json'); }catch(e){}
  function read(){ var t=null;
    try{ if(fs&&fs.existsSync(file)) t=JSON.parse(fs.readFileSync(file,'utf8')); }catch(e){}
    if(!t){ try{ t=JSON.parse(localStorage.getItem('fwp.theme')); }catch(e){} }
    t=t||{}; return {mode:t.mode||DEF.mode, accent:t.accent||DEF.accent}; }
  function write(t){ try{ localStorage.setItem('fwp.theme',JSON.stringify(t)); }catch(e){}
    try{ if(fs){ fs.mkdirSync(require('path').dirname(file),{recursive:true}); fs.writeFileSync(file,JSON.stringify(t)); } }catch(e){} }
  var cur=read();
  function apply(t, animate){ var h=document.documentElement;
    if(animate){ h.classList.add('fx-theming'); clearTimeout(apply._t); apply._t=setTimeout(function(){h.classList.remove('fx-theming');},400); }
    h.setAttribute('data-fx-theme',t.mode); h.setAttribute('data-fx-accent',t.accent);
    subs.forEach(function(f){ try{f(t);}catch(e){} }); }
  apply(cur,false);
  // follow changes made in other panels (each CEP panel is its own page)
  if(fs&&file){ try{ fs.watchFile(file,{interval:700},function(){ var t=read(); if(t.mode!==cur.mode||t.accent!==cur.accent){ cur=t; apply(cur,true); render(); } }); }catch(e){} }
  var mounted=[];
  function render(){ mounted.forEach(function(el){
    el.innerHTML='<div class="fx-themepick"><div class="fx-label">Appearance</div><div class="fx-modes">'+
      MODES.map(function(m){return '<button class="fx-mode'+(m.id===cur.mode?' is-on':'')+'" data-mode="'+m.id+'" style="background:'+m.bg+'"><i style="background:'+m.bar+'"></i><span'+(m.id==='light'?' style="color:#555"':'')+'>'+m.label+'</span></button>';}).join('')+
      '</div><div class="fx-label">Accent</div><div class="fx-swatches">'+
      ACCENTS.map(function(a){return '<button class="fx-sw'+(a.id===cur.accent?' is-on':'')+'" data-accent="'+a.id+'" title="'+a.id+'" style="background:'+a.c+'"></button>';}).join('')+'</div></div>';
  }); }
  function set(p){ cur={mode:p.mode||cur.mode, accent:p.accent||cur.accent}; write(cur); apply(cur,true); render(); }
  document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-mode],[data-accent]');
    if(!b||!b.closest('.fx-themepick')) return; set(b.dataset.mode?{mode:b.dataset.mode}:{accent:b.dataset.accent}); });
  window.FWP_THEME={ get:function(){return cur;}, set:set, modes:MODES, accents:ACCENTS,
    mount:function(el){ if(el&&mounted.indexOf(el)<0) mounted.push(el); render(); }, onChange:function(f){subs.push(f);} };
})();
