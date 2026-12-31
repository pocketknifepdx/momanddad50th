(function(){
  var endpoint = (window.PROM || {}).endpoint;
  var form = document.getElementById('photo-form');
  var drop = document.getElementById('drop');
  var input = document.getElementById('files');
  var queueEl = document.getElementById('queue');
  var status = form.querySelector('.status');
  var btn = form.querySelector('button[type=submit]');
  var MAX = 20, MAX_EDGE = 2200, QUALITY = 0.85;
  var queue = [];

  function setStatus(msg, cls){ status.className = 'status' + (cls ? ' ' + cls : ''); status.textContent = msg || ''; }

  // ---------- choosing files ----------
  drop.addEventListener('click', function(){ input.click(); });
  drop.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  ['dragenter','dragover'].forEach(function(t){ drop.addEventListener(t, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave','drop'].forEach(function(t){ drop.addEventListener(t, function(e){ e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function(e){ add(e.dataTransfer.files); });
  input.addEventListener('change', function(){ add(input.files); input.value = ''; });

  function add(files){
    Array.prototype.forEach.call(files, function(f){
      if (!/^image\//.test(f.type) || queue.length >= MAX) return;
      var item = { file: f, url: URL.createObjectURL(f), state: 'Ready' };
      var li = document.createElement('li');
      var img = document.createElement('img'); img.src = item.url; img.alt = '';
      var st = document.createElement('span'); st.className = 'st'; st.textContent = 'Ready';
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'rm'; rm.textContent = '\u00d7'; rm.setAttribute('aria-label', 'Remove photo');
      rm.addEventListener('click', function(){ queue.splice(queue.indexOf(item), 1); li.remove(); });
      li.append(img, st, rm); queueEl.appendChild(li);
      item.li = li; item.st = st; item.rm = rm;
      queue.push(item);
    });
    if (queue.length >= MAX) setStatus('That\u2019s 20 photos. Upload these, then add more!');
  }

  // ---------- resize in the browser so big phone photos upload fast ----------
  function shrink(file){
    return new Promise(function(resolve, reject){
      var img = new Image();
      img.onload = function(){
        var s = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', QUALITY).split(',')[1]);
      };
      img.onerror = function(){ reject(new Error('Could not read ' + file.name)); };
      img.src = URL.createObjectURL(file);
    });
  }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    setStatus('');
    if (!form.reportValidity()) return;
    var pending = queue.filter(function(q){ return q.state !== 'Done'; });
    if (!pending.length) { setStatus('Choose at least one photo first.', 'err'); return; }
    if (!endpoint) { setStatus('Uploads open very soon. Please check back shortly!', 'err'); return; }
    btn.disabled = true;
    var done = 0, failed = 0;
    pending.reduce(function(p, item){
      return p.then(function(){
        item.st.textContent = 'Uploading…'; item.rm.hidden = true;
        return shrink(item.file).then(function(b64){
          var body = new URLSearchParams();
          body.set('action', 'photo');
          body.set('by', form.by.value);
          body.set('when', form.when.value);
          body.set('caption', form.caption.value);
          body.set('website', form.website.value);
          body.set('filename', item.file.name.replace(/\.[^.]+$/, '') + '.jpg');
          body.set('data', b64);
          return fetch(endpoint, { method: 'POST', body: body }).then(function(r){ return r.json(); });
        }).then(function(res){
          if (!res.ok) throw new Error(res.error);
          item.state = 'Done'; item.st.textContent = '\u2713 Added'; done++;
        }).catch(function(err){
          console.error(err); item.st.textContent = 'Failed, try again'; item.rm.hidden = false; failed++;
        });
      });
    }, Promise.resolve()).then(function(){
      btn.disabled = false;
      if (failed) setStatus(done + ' uploaded, ' + failed + ' didn\u2019t make it. Hit Upload to retry.', 'err');
      else { setStatus('Thank you! ' + done + ' photo' + (done === 1 ? '' : 's') + ' added to the wall.', 'ok'); setTimeout(function(){ queue = []; queueEl.innerHTML = ''; }, 2500); }
      load();
    });
  });

  // ---------- gallery ----------
  var gallery = document.getElementById('gallery');
  var empty = document.getElementById('empty');
  var photos = [], filter = 'all';
  document.querySelectorAll('.tabs button').forEach(function(b){
    b.addEventListener('click', function(){
      filter = b.getAttribute('data-filter');
      document.querySelectorAll('.tabs button').forEach(function(x){ x.setAttribute('aria-pressed', x === b); });
      render();
    });
  });

  function dlUrl(id){ return 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id); }
  function thumb(id, w){ return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + w; }

  function render(){
    gallery.innerHTML = '';
    var list = photos.filter(function(p){ return filter === 'all' || p.when === filter; });
    empty.hidden = list.length > 0;
    list.forEach(function(p){
      var fig = document.createElement('figure');
      var img = document.createElement('img'); img.loading = 'lazy'; img.src = thumb(p.id, 700); img.alt = p.caption || ('Photo from ' + p.by);
      var cap = document.createElement('figcaption');
      if (p.caption) { var b = document.createElement('b'); b.textContent = p.caption; cap.appendChild(b); }
      cap.appendChild(document.createTextNode('from ' + (p.by || 'a guest')));
      var dl = document.createElement('a');
      dl.className = 'dl-link'; dl.href = dlUrl(p.id); dl.target = '_blank'; dl.rel = 'noopener';
      dl.textContent = '\u2b07 Download';
      dl.addEventListener('click', function(e){ e.stopPropagation(); });
      cap.appendChild(dl);
      fig.append(img, cap);
      fig.addEventListener('click', function(){ openLb(p); });
      gallery.appendChild(fig);
    });
  }

  function load(){
    if (!endpoint) { render(); return; }
    fetch(endpoint + '?action=photos').then(function(r){ return r.json(); })
      .then(function(res){ photos = (res && res.photos) || []; render(); })
      .catch(function(e){ console.error(e); render(); });
  }

  // ---------- lightbox ----------
  var lb = document.getElementById('lightbox');
  var lbImg = lb.querySelector('img'), lbP = lb.querySelector('p');
  function openLb(p){
    lbImg.src = thumb(p.id, 1800); lbImg.alt = p.caption || '';
    lbP.textContent = (p.caption ? p.caption + ' \u2014 ' : '') + 'from ' + (p.by || 'a guest');
    lb.querySelector('.dl').href = dlUrl(p.id);
    lb.classList.add('open'); lb.querySelector('button').focus();
  }
  function closeLb(){ lb.classList.remove('open'); lbImg.src = ''; }
  lb.addEventListener('click', function(e){ if (e.target === lb || e.target.tagName === 'BUTTON') closeLb(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeLb(); });

  load();
})();
