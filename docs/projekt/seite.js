/* Das mitlaufende Display: Zustand je Abschnitt, Zustandswahl im Abschnitt „Ring“,
   Mond von heute mit der Formel aus firmware/elektra_display.cc (ZeichneMond). */
(function () {
  "use strict";
  var FARBE = { schlaeft: "#8a7a66", verbindet: "#e8a33d", hoert: "#e8a33d", arbeitet: "#e8a33d", antwortet: "#86b36b", meldung: "#e0763c" };
  var NAME = {
    schlaeft: { de: "Schläft", en: "Sleeps" }, verbindet: { de: "Verbindet", en: "Connects" },
    hoert: { de: "Hört zu", en: "Listens" }, arbeitet: { de: "Arbeitet", en: "Works" },
    antwortet: { de: "Antwortet", en: "Answers" }, meldung: { de: "Meldung", en: "Message" }
  };
  var geraet, unterschrift, aktuell = "schlaeft", aktAbschnitt = null, gewaehlt = null, imRing = false;

  function mond() {
    var periode = 29.530588853, referenz = 947182440; // Neumond 6.1.2000, 18:14 UTC
    var t = Date.now() / 1000;
    var alter = ((t - referenz) % (periode * 86400)) / 86400; if (alter < 0) alter += periode;
    var phi = 2 * Math.PI * alter / periode, zunehmend = alter < periode / 2;
    var r = 46, c = Math.cos(phi), rx = Math.abs(c) * r, oben = "180 " + (180 - r), unten = "180 " + (180 + r);
    var d = zunehmend
      ? "M" + oben + " A" + r + " " + r + " 0 0 1 " + unten + " A" + rx + " " + r + " 0 0 " + (c > 0 ? 0 : 1) + " " + oben
      : "M" + oben + " A" + r + " " + r + " 0 0 0 " + unten + " A" + rx + " " + r + " 0 0 " + (c > 0 ? 1 : 0) + " " + oben;
    document.getElementById("mondlicht").setAttribute("d", d);
  }

  function zeige(z, abschnitt) {
    aktuell = z; aktAbschnitt = abschnitt;
    geraet.setAttribute("data-z", z);
    document.documentElement.style.setProperty("--ring", FARBE[z]);
    geraet.setAttribute("data-figur", abschnitt && abschnitt.hasAttribute("data-figur") ? "1" : "0");
    geraet.setAttribute("data-symbole", abschnitt && abschnitt.hasAttribute("data-symbole") ? "1" : "0");
    unterschrift.textContent = window.elSprache.L(NAME[z]);
    [].forEach.call(document.querySelectorAll(".wahl button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-z") === z)); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    geraet = document.getElementById("geraet"); unterschrift = document.getElementById("unterschrift");
    mond();
    var abschnitte = [].slice.call(document.querySelectorAll(".abschnitt[data-zustand]"));
    var navlinks = [].slice.call(document.querySelectorAll(".kopf nav a[href^='#']"));
    var beob = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (!e.isIntersecting) return;
        var s = e.target; imRing = s.id === "ring";
        zeige(imRing && gewaehlt ? gewaehlt : s.getAttribute("data-zustand"), s);
        navlinks.forEach(function (a) { a.classList.toggle("an", a.getAttribute("href") === "#" + s.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    abschnitte.forEach(function (s) { beob.observe(s); });
    [].forEach.call(document.querySelectorAll(".wahl button"), function (b) {
      b.addEventListener("click", function () { gewaehlt = b.getAttribute("data-z"); zeige(gewaehlt, document.getElementById("ring")); });
    });
    window.elSprache.bei(function () { zeige(aktuell, aktAbschnitt); });
    zeige("schlaeft", abschnitte[0]);
  });
})();
