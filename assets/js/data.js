window.KKLM = {
  formEndpoint: (function () {
    try {
      return new URL('../../api/contact.php', document.currentScript.src).pathname;
    } catch (_) {
      return '/api/contact.php';
    }
  })(),
  /* API PHP (api/README.md); "" = abrir o e-mail do utilizador */
  en: {
    'FACIM 2025': 'FACIM 2025',
    'Presença institucional': 'Institutional presence',
    'Seminário KKLM': 'KKLM Seminar',
    'Clientes e parceiros': 'Clients and partners',
  },
  events: [
    {
      t: 'FACIM 2025',
      s: 'Presença institucional',
      imgs: [
        'assets/img/55-645629.webp',
        'assets/img/57-2a6712.webp',
        'assets/img/59-e35647.webp',
        'assets/img/61-3e7372.webp',
      ],
    },
    {
      t: 'Seminário KKLM',
      s: 'Clientes e parceiros',
      imgs: [
        'assets/img/56-44dac0.webp',
        'assets/img/58-550f08.webp',
        'assets/img/60-9cf6f6.webp',
        'assets/img/62-358ead.webp',
        'assets/img/63-e7b051.webp',
        'assets/img/64-0cfe35.webp',
        'assets/img/65-75bc7b.webp',
        'assets/img/66-4bd8d0.webp',
      ],
    },
  ],
};
