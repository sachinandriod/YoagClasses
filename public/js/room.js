(function () {
  var el = document.getElementById('meet');
  var errBox = document.getElementById('room-error');
  function fail() { errBox.classList.remove('d-none'); }

  if (typeof JitsiMeetExternalAPI === 'undefined') return fail();

  var api = new JitsiMeetExternalAPI(el.dataset.domain, {
    roomName: el.dataset.room,
    jwt: el.dataset.jwt || undefined,
    parentNode: el,
    width: '100%',
    height: '100%',
    userInfo: { displayName: el.dataset.name },
    configOverwrite: {
      subject: el.dataset.title,
      prejoinConfig: { enabled: true },
      disableDeepLinking: true,
      startWithAudioMuted: true,
      disableInviteFunctions: true,
    },
    interfaceConfigOverwrite: {
      SHOW_JITSI_WATERMARK: false,
      SHOW_BRAND_WATERMARK: false,
      MOBILE_APP_PROMO: false,
    },
  });

  api.addEventListener('readyToClose', function () { location.href = el.dataset.home; });
})();
