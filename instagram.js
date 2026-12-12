/* Amorf: "Son paylaşımlar" bölümü.
   ig/feed.json dosyasını okur (GitHub'daki günlük görev yazar) ve
   İletişim bölümünün hemen üstüne Instagram paylaşımlarını ekler. */
(function () {
  var PROFILE = "https://www.instagram.com/amorf.restorasyon.mimarlik/";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function fmtDate(d) {
    if (!d) return "";
    var p = d.split("-");
    var ay = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
    return parseInt(p[2], 10) + " " + ay[parseInt(p[1], 10) - 1] + " " + p[0];
  }

  var css =
    ".igf-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:28px}" +
    "@media(max-width:900px){.igf-grid{grid-template-columns:repeat(2,1fr)}}" +
    ".igf-card{position:relative;display:block;aspect-ratio:9/16;overflow:hidden;background:var(--plane,#e3e3df);color:#fff;text-decoration:none}" +
    ".igf-card img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}" +
    ".igf-card:hover img{transform:scale(1.03)}" +
    ".igf-card:focus-visible{outline:2px solid var(--ink,#141414);outline-offset:3px}" +
    ".igf-meta{position:absolute;left:0;right:0;bottom:0;padding:28px 12px 10px;font-size:13px;line-height:1.35;background:linear-gradient(transparent,rgba(0,0,0,.72))}" +
    ".igf-play{position:absolute;top:10px;right:10px;width:28px;height:28px;border-radius:50%;background:rgba(0,0,0,.55)}" +
    ".igf-play:after{content:'';position:absolute;left:11px;top:8px;border-style:solid;border-width:6px 0 6px 9px;border-color:transparent transparent transparent #fff}" +
    ".igf-head{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:16px}" +
    ".igf-head p{margin:8px 0 0;color:var(--mute,#5c5c58)}";

  function render(feed) {
    var items = (feed && feed.items) || [];
    if (!items.length) return;

    var style = el("style");
    style.textContent = css;
    document.head.appendChild(style);

    var sec = el("section", "band");
    sec.id = "paylasimlar";
    var wrap = el("div", "wrap");
    var head = el("div", "igf-head");
    var left = el("div");
    left.appendChild(el("h2", "", "Son paylaşımlar"));
    left.appendChild(el("p", "", "Şantiyelerimizden güncel kareler. Her gün Instagram hesabımızdan otomatik olarak güncellenir."));
    var follow = el("a", "btn", "Instagram'da takip edin");
    follow.href = PROFILE;
    follow.target = "_blank";
    follow.rel = "noopener";
    head.appendChild(left);
    head.appendChild(follow);
    wrap.appendChild(head);

    var grid = el("div", "igf-grid");
    items.slice(0, 8).forEach(function (it) {
      var a = el("a", "igf-card");
      a.href = it.link || PROFILE;
      a.target = "_blank";
      a.rel = "noopener";
      var img = el("img");
      img.src = it.image;
      img.loading = "lazy";
      img.alt = it.text || "Amorf Restorasyon Instagram paylaşımı";
      a.appendChild(img);
      if (it.video) a.appendChild(el("span", "igf-play"));
      a.appendChild(el("span", "igf-meta", fmtDate(it.date)));
      a.setAttribute("aria-label", (it.reel ? "Reels: " : "Paylaşım: ") + (it.text || fmtDate(it.date)));
      grid.appendChild(a);
    });
    wrap.appendChild(grid);
    sec.appendChild(wrap);

    var anchor = document.getElementById("iletisim") || document.querySelector("footer");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor);
    else document.body.appendChild(sec);
  }

  fetch("ig/feed.json", { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(render)
    .catch(function () {});
})();
