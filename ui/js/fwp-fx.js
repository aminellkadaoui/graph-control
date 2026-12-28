/* FWP fx: the button light follows the pointer (sets --px/--py on .fx-btn). */
(function(){
  function at(e){
    var b = e.target && e.target.closest && e.target.closest('button, .fx-btn, .gc-preset, .expr-item');
    if(!b) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty('--px', (e.clientX - r.left) + 'px');
    b.style.setProperty('--py', (e.clientY - r.top) + 'px');
  }
  document.addEventListener('pointermove', at, {passive:true});
  document.addEventListener('pointerdown', at, {passive:true});
})();
