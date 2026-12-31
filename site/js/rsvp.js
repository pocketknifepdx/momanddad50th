(function(){
  var form = document.getElementById('rsvp-form');
  if (!form) return;
  var status = form.querySelector('.status');
  var btn = form.querySelector('button[type=submit]');
  var guestsWrap = document.getElementById('guest-fields');
  var endpoint = (window.PROM || {}).endpoint;

  form.addEventListener('change', function(){
    var yes = form.querySelector('input[name=attending]:checked');
    guestsWrap.hidden = !(yes && yes.value === 'Yes');
  });

  form.addEventListener('submit', function(e){
    e.preventDefault();
    status.className = 'status'; status.textContent = '';
    if (!form.reportValidity()) return;
    if (!form.email.value.trim() && !form.phone.value.trim()) {
      status.className = 'status err';
      status.textContent = 'Please add an email or a phone number so we can reach you.';
      form.email.focus();
      return;
    }
    if (!form.querySelector('input[name=attending]:checked')) {
      status.className = 'status err';
      status.textContent = 'Please choose whether you\u2019re coming.';
      return;
    }
    if (!endpoint) {
      status.className = 'status err';
      status.textContent = 'RSVPs open very soon — please check back shortly!';
      return;
    }
    var data = new URLSearchParams(new FormData(form));
    data.set('action', 'rsvp');
    btn.disabled = true; btn.textContent = 'Sending, one moment…';
    fetch(endpoint, { method: 'POST', body: data })
      .then(function(r){ return r.json(); })
      .then(function(res){
        if (!res.ok) throw new Error(res.error || 'Something went wrong');
        var attending = data.get('attending') === 'Yes';
        form.innerHTML = '<div class="thanks" tabindex="-1"><h3>' + (attending ? 'See you on the dance floor!' : 'We\u2019ll miss you!') +
          '</h3><p>' + (attending ? 'Your RSVP is in. Thank you! There\u2019s nothing else you need to do. Start practicing your slow dance.' : 'Thanks for letting us know. Feel free to leave Kathi & Jeff a note on the photo page.') +
          '</p><p><a class="btn gold" href="photos.html">Share a photo</a></p></div>';
        form.scrollIntoView({behavior:'smooth', block:'start'}); var t = form.querySelector('.thanks'); if (t) t.focus({preventScroll:true});
      })
      .catch(function(err){
        btn.disabled = false; btn.textContent = 'Send my RSVP';
        status.className = 'status err';
        status.textContent = 'Hmm, that didn\u2019t go through. Please try again in a moment.';
        console.error(err);
      });
  });
})();
