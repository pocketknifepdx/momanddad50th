(function(){
  var P = window.PROM || {};
  // Fill event details
  document.querySelectorAll('[data-event]').forEach(function(el){
    var v = P[el.getAttribute('data-event')];
    if (v) { el.textContent = v; el.classList.remove('tbd'); }
  });
  document.querySelectorAll('[data-event-href]').forEach(function(el){
    var v = P[el.getAttribute('data-event-href')];
    if (v) { el.href = v; el.hidden = false; }
  });
  document.querySelectorAll('[data-show-if]').forEach(function(el){
    if (P[el.getAttribute('data-show-if')]) el.hidden = false;
  });
  document.querySelectorAll('[data-mailto]').forEach(function(el){
    var v = P[el.getAttribute('data-mailto')];
    if (v) { el.href = 'mailto:' + v; el.textContent = v; }
  });
  // Photo slots: show the real photo if the file exists, else keep the illustrated placeholder
  document.querySelectorAll('img.photo').forEach(function(img){
    function gone(){ if (img.parentNode) img.remove(); }
    img.addEventListener('error', gone);
    // only treat it as missing once the browser has really finished trying
    window.addEventListener('load', function(){ if (img.complete && img.naturalWidth === 0) gone(); });
  });
  // Year in footer
  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
})();
