/* Dados editáveis. formEndpoint: URL de um serviço de envio (ex.: Formspree) para enviar os formulários sem abrir o e-mail.
   events: para acrescentar um evento, junte um objeto {t, s, imgs:[...], date, place, d}.
   en: tradução inglesa dos textos dos eventos (chave = texto em português); sem entrada, a página inglesa mostra o português. */
window.KKLM = {
   "formEndpoint": (function () { try { return new URL("../../api/contact.php", document.currentScript.src).pathname } catch (_) { return "/api/contact.php" } })(), /* API PHP (api/README.md); "" = abrir o e-mail do utilizador */
   "en": {
      "FACIM 2025": "FACIM 2025",
      "Presença institucional": "Institutional presence",
      "Seminário KKLM": "KKLM Seminar",
      "Clientes e parceiros": "Clients and partners"
   },
   "events": [
      {
         "t": "FACIM 2025",
         "s": "Presença institucional",
         "imgs": [
            "assets/img/55-645629.jpg",
            "assets/img/57-2a6712.jpg",
            "assets/img/59-e35647.jpg",
            "assets/img/61-3e7372.jpg"
         ]
      },
      {
         "t": "Seminário KKLM",
         "s": "Clientes e parceiros",
         "imgs": [
            "assets/img/56-44dac0.jpg",
            "assets/img/58-550f08.jpg",
            "assets/img/60-9cf6f6.jpg",
            "assets/img/62-358ead.jpg",
            "assets/img/63-e7b051.jpg",
            "assets/img/64-0cfe35.jpg",
            "assets/img/65-75bc7b.jpg",
            "assets/img/66-4bd8d0.jpg"
         ]
      }
   ]
};
