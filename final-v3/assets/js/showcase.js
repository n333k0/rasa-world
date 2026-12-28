// Product integration (Tristan, 2026-12-15): the carousel from the current Lovable site, kept exactly as it is there:
// Hawke Media, Rivian, WHEN Justice and 100 Thieves x Oakley. Built into every [data-pi] element (home and Tabulah page).
(() => {
  const SLIDES = [
    { k: "Hawke Media", logo: "hawke-media-white.png", img: "01-hawke-media.webp", w: 1400, h: 707,
      d: "Hawkefest ticketing, powered by Tabulah by RASA.",
      alt: "Hawkefest ticketing in Tabulah by RASA" },
    { k: "Rivian", logo: "rivian-white.svg", img: "02-rivian.webp", w: 2032, h: 710,
      d: "RASA's Tabulah software powered test-drive sign-ups, VVIP tiering, branded event passes, and post-event survey capture for Rivian.",
      alt: "Four Tabulah screens showing Rivian event passes, test-drive sign-ups, survey capture and registration tiers" },
    { k: "WHEN Justice", logo: "when-justice.png", img: "03-when-justice.webp", w: 2408, h: 964,
      d: "RASA's software embedded WHEN Justice into every ticket purchase, from pass selection to donation choice, driving the $500K+ raised together.",
      alt: "WHEN Justice integration screens showing pass selection and donation choice" },
    { k: "Oakley", logo: "oakley.png", img: "04-100-thieves-x-oakley.webp", w: 1000, h: 667,
      d: "Event pages on Tabulah by RASA: 100 Thieves LAN Rave presented by Oakley, Aston Martin Galpin, Miss Sixty x Mowalola x H. Lorenzo.",
      alt: "Tabulah event pages for 100 Thieves LAN Rave, Aston Martin Galpin, and Miss Sixty x Mowalola x H. Lorenzo" },
  ];
  const pad = (n) => String(n).padStart(2, "0");
  const arrow = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>`;

  document.querySelectorAll("[data-pi]").forEach((root) => {
    if (root.dataset.piReady) return;
    root.dataset.piReady = "1";
    const dir = (root.dataset.base || "") + "../final/assets/img/final/tabulah/pi/";
    const id = "pi" + Math.random().toString(36).slice(2, 7);
    root.innerHTML = `
      <p class="eyebrow pi-k">Product integration</p>
      <div class="pi-tabs" role="tablist" aria-label="Product integration case studies">
        ${SLIDES.map((s, i) => `<button class="pi-tab" role="tab" id="${id}-t${i}" aria-controls="${id}-p${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
          <img src="${dir}logos/${s.logo}" alt="${s.k}" loading="lazy" decoding="async"></button>`).join("")}
        <i class="pi-bar" aria-hidden="true"></i>
      </div>
      <div class="pi-stage">
        ${SLIDES.map((s, i) => `<div class="pi-slide${i === 0 ? " on" : ""}" role="tabpanel" id="${id}-p${i}" aria-labelledby="${id}-t${i}"${i === 0 ? "" : " hidden"}>
          <div class="pi-copy">
            <img class="pi-logo" src="${dir}logos/${s.logo}" alt="" loading="lazy" decoding="async">
            <p class="pi-d">${s.d}</p>
          </div>
          <figure class="pi-img"><img src="${dir}${s.img}" alt="${s.alt}" width="${s.w}" height="${s.h}" loading="lazy" decoding="async"></figure>
        </div>`).join("")}
      </div>
      <div class="pi-nav">
        <p class="pi-n"><span class="pi-cur">01</span> / ${pad(SLIDES.length)}</p>
        <button class="pi-arr pi-prev" aria-label="Previous case study">${arrow("M19 12H5m6-6-6 6 6 6")}</button>
        <button class="pi-arr pi-next" aria-label="Next case study">${arrow("M5 12h14m-6-6 6 6-6 6")}</button>
      </div>`;

    const tabs = [...root.querySelectorAll(".pi-tab")];
    const slides = [...root.querySelectorAll(".pi-slide")];
    const bar = root.querySelector(".pi-bar");
    const cur = root.querySelector(".pi-cur");
    let at = 0;
    const place = () => {
      const t = tabs[at];
      bar.style.width = t.offsetWidth + "px";
      bar.style.transform = `translateX(${t.offsetLeft}px)`;
    };
    const go = (n, focus) => {
      at = (n + SLIDES.length) % SLIDES.length;
      tabs.forEach((t, i) => { t.setAttribute("aria-selected", i === at); t.tabIndex = i === at ? 0 : -1; });
      slides.forEach((s, i) => { s.hidden = i !== at; s.classList.toggle("on", i === at); });
      cur.textContent = pad(at + 1);
      place();
      if (focus) tabs[at].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => go(i));
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1, true); }
      });
    });
    root.querySelector(".pi-prev").addEventListener("click", () => go(at - 1));
    root.querySelector(".pi-next").addEventListener("click", () => go(at + 1));
    // swipe on phones
    let x0 = null;
    const stage = root.querySelector(".pi-stage");
    stage.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) go(at + (dx < 0 ? 1 : -1));
    });
    addEventListener("resize", place);
    tabs.forEach((t) => t.querySelector("img").addEventListener("load", place));
    requestAnimationFrame(place);
  });
})();
