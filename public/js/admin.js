(function () {
  var fmt = { dateStyle: 'full', timeStyle: 'short' };

  // show session times in the viewer's own timezone
  document.querySelectorAll('time.local-time').forEach(function (t) {
    t.textContent = new Date(t.getAttribute('datetime')).toLocaleString(undefined, fmt);
  });

  // datetime-local has no timezone: send a proper ISO string from the browser
  var form = document.getElementById('create-form');
  var start = document.getElementById('startsAt');
  var iso = document.getElementById('startsAtISO');
  var d = new Date(Date.now() + 3600e3);
  d.setMinutes(0, 0, 0);
  start.value = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  form.addEventListener('submit', function () { iso.value = new Date(start.value).toISOString(); });

  document.querySelectorAll('form.confirm-delete').forEach(function (f) {
    f.addEventListener('submit', function (e) { if (!confirm('Delete this session?')) e.preventDefault(); });
  });

  // copy-to-clipboard invite message
  document.querySelectorAll('.copy-invite').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var when = new Date(btn.dataset.start).toLocaleString(undefined, fmt);
      var msg = 'Namaste! Join our online yoga class "' + btn.dataset.title + '".\n' +
        'When: ' + when + '\n' +
        'Session code: ' + btn.dataset.code + '\n' +
        'Join here: ' + btn.dataset.url + '\n' +
        'Tip: join 5 minutes early, and allow camera & microphone.';
      var done = function () {
        var old = btn.innerHTML;
        btn.innerHTML = '<i class="bi bi-check2"></i> Copied';
        setTimeout(function () { btn.innerHTML = old; }, 1800);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(msg).then(done, function () { prompt('Copy invite:', msg); });
      else prompt('Copy invite:', msg);
    });
  });
})();
