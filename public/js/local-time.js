document.querySelectorAll('time.local-time').forEach(function (t) {
  t.textContent = new Date(t.getAttribute('datetime')).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' });
});
