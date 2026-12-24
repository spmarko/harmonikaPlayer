"use strict";
/* Prenos v živo. Ne pošilja zvoka, ampak samo pritiske gumbov, smer meha in nastavitve;
   zvok zaigra harmonika pri gledalcu. Povezava gre neposredno med brskalniki (WebRTC),
   javni strežnik PeerJS jih samo predstavi drugega drugemu. */
{
  const PREDPONA = "frajton404-", ZAMIK = 180;                    // ms zaloge, da ritem ostane točen
  const MOZNOSTI = window.PEER_MOZNOSTI || {};                    // tu lahko nastaviš svoj strežnik PeerJS
  const el = (ime, lastnosti = {}, ...otroci) => { const e = Object.assign(document.createElement(ime), lastnosti); e.append(...otroci); return e; };
  const naKodo = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
  const vrstica = $("zivo");
  const TON = /^(C|Cis|D|Es|E|F|Fis|G|As|A|B|H)[1-8]$/;

  const stanje = () => ({
    izbire: Object.fromEntries(["model", "uglasitev", "zvok"].map(i => [i, $(i).value])),
    drsniki: Object.fromEntries(DRSNIKI.map(d => [d.id, +d.value])),
    poltoni: tonS, smer: smer(), drzani: gumbi.filter(g => g.ustavi).map(g => g.oznaka)
  });

  /* ===== Oddajanje ===== */
  let peer = null, gledalci = new Set(), utrip = 0, poskus = 0;
  const poslji = m => { m.t = Math.round(performance.now()); for (const c of gledalci) if (c.open) c.send(m); };
  function stej(){ const s = $("zivoStevilo"); if (s) s.textContent = "Gledalcev: " + [...gledalci].filter(c => c.open).length; }
  function koncaj(sporocilo){
    window.oddaj = () => {}; clearInterval(utrip);
    if (peer) { poslji({e:"k"}); const p = peer; peer = null; setTimeout(() => p.destroy(), 300); }
    gledalci.clear(); zacetniGumb(sporocilo);
  }
  function razlog(vrsta){
    if (vrsta === "browser-incompatible") return "Ta brskalnik ne podpira prenosa v živo (WebRTC). Poskusi v Chromu ali Edgeu.";
    return "Povezovalni strežnik 0.peerjs.com ni dosegljiv (" + String(vrsta || "neznano") + "). Verjetno ga blokira omrežje, VPN ali dodatek v brskalniku. Poskusi prek mobilnih podatkov.";
  }
  function zacni(){
    let koda; try { koda = localStorage.getItem("harmonika-zivo"); } catch (e) {}
    if (!/^[a-z0-9]{10}$/.test(koda || "")) koda = naKodo();
    try { localStorage.setItem("harmonika-zivo", koda); } catch (e) {}
    if (!poskus) vrstica.replaceChildren(el("span", {textContent:"Povezujem …"}));
    const p = peer = new Peer(PREDPONA + koda, MOZNOSTI);
    p.on("open", () => { poskus = 0; if (peer === p && !$("zivoStevilo")) vZivo(koda); });
    p.on("connection", c => {
      c.on("open", () => { gledalci.add(c); c.send({e:"s", t:Math.round(performance.now()), ...stanje()}); stej(); });
      const proc = () => { gledalci.delete(c); stej(); };
      c.on("close", proc); c.on("error", proc);
    });
    p.on("disconnected", () => { if (peer === p) setTimeout(() => { if (peer === p && p.disconnected && !p.destroyed) p.reconnect(); }, 2000); });
    p.on("error", e => {
      if (peer !== p) return;
      if (e.type === "unavailable-id") {                     // po osvežitvi strani je koda še nekaj sekund zasedena
        p.destroy(); peer = null;
        if (++poskus > 4) { try { localStorage.removeItem("harmonika-zivo"); } catch (x) {} poskus = 0; }
        setTimeout(zacni, 2500);
      } else if (!$("zivoStevilo")) {
        peer = null; p.destroy();
        if (++poskus < 4) { vrstica.replaceChildren(el("span", {textContent:`Povezujem … (poskus ${poskus + 1} od 4)`})); setTimeout(zacni, 1500 * poskus); return; }
        poskus = 0; zacetniGumb(razlog(e.type));
      }
    });
  }
  function vZivo(koda){
    const naslov = location.href.split("#")[0] + "#gledaj=" + koda;
    const polje = el("input", {readOnly:true, value:naslov, id:"zivoNaslov", ariaLabel:"Povezava za gledalce"});
    const kopiraj = el("button", {type:"button", textContent:"Kopiraj povezavo"});
    kopiraj.onclick = async () => { try { await navigator.clipboard.writeText(naslov); kopiraj.textContent = "Kopirano"; } catch (e) { polje.select(); } setTimeout(() => kopiraj.textContent = "Kopiraj povezavo", 1800); kopiraj.blur(); };
    const konec = el("button", {type:"button", textContent:"Končaj"}); konec.onclick = () => koncaj();
    vrstica.replaceChildren(el("b", {className:"rdece", textContent:"● V ŽIVO"}), el("span", {id:"zivoStevilo"}), polje, kopiraj, konec);
    polje.onfocus = () => polje.select(); polje.onkeydown = e => e.stopPropagation();
    stej();
    window.oddaj = (e, v) => poslji({e, v});
    utrip = setInterval(() => poslji({e:"p"}), 4000);
  }
  const nastavitve = () => { if (peer) setTimeout(() => poslji({e:"n", ...stanje()})); };
  document.addEventListener("change", nastavitve);
  $("tabelaS").addEventListener("click", nastavitve);
  function zacetniGumb(sporocilo){
    const b = el("button", {type:"button", textContent:"Igram v živo", id:"zivoZacni"}); b.onclick = () => { b.blur(); zacni(); };
    vrstica.replaceChildren(b); if (sporocilo) vrstica.append(el("span", {textContent:sporocilo}));
  }

  /* ===== Gledanje ===== */
  function gledaj(koda){
    window.gledam = true; document.body.classList.add("gledam");
    const napis = el("span", {id:"zivoNapis", textContent:"Povezujem …"});
    const nazaj = el("button", {type:"button", textContent:"Igraj sam"}); nazaj.onclick = () => { location.hash = ""; };
    vrstica.replaceChildren(el("b", {className:"rdece", textContent:"● Gledaš v živo"}), napis, nazaj);
    const zvok = el("button", {type:"button", id:"zivoZvok", textContent:"Klikni za zvok"});
    zvok.onclick = () => { pripraviZvok(); zvok.remove(); }; document.body.append(zvok);

    let osnova = Infinity, zadnji = 0, zadnjic = 0, conn = null, p = null, caka = 0;
    const vsiGor = () => { for (const v of [...drzani.keys()]) spusti(v); };
    const poOznaki = o => gumbi.find(g => g.oznaka === o);
    function uporabi(m){                                       // podatki so od drugod: uporabi samo veljavne
      for (const i of ["model", "uglasitev", "zvok"]) { const v = m.izbire && m.izbire[i]; if ([...$(i).options].some(o => o.value === v)) $(i).value = v; }
      for (const d of DRSNIKI) { const v = m.drsniki && m.drsniki[d.id]; if (Number.isFinite(v)) d.value = v; }
      const novi = {}; for (const o of OZNAKE.S) { const t = m.poltoni && m.poltoni[o]; if (Array.isArray(t)) novi[o] = [0, 1].map(k => TON.test(t[k]) ? t[k] : ""); }
      tonS = novi; uporabiZamik(false); tabelaS(); nastaviBarvo(); nabori();
    }
    const nastaviSmer = s => { if (smer() !== (s ? 1 : 0)) obrni(() => zaklep = !!s); };
    function izvedi(m){
      if (m.e === "d") { const g = poOznaki(m.v); if (g) pritisni("x" + m.v, g); }
      else if (m.e === "u") spusti("x" + m.v);
      else if (m.e === "m") nastaviSmer(m.v);
      else if (m.e === "s" || m.e === "n") {
        vsiGor(); uporabi(m); nastaviSmer(m.smer);
        if (Array.isArray(m.drzani)) for (const o of m.drzani.slice(0, 60)) { const g = poOznaki(o); if (g) pritisni("x" + o, g); }
      } else if (m.e === "k") { vsiGor(); napis.textContent = "Harmonikar je končal. Hvala za poslušanje!"; }
    }
    function prejmi(m){
      if (!m || typeof m !== "object" || !Number.isFinite(m.t)) return;
      const zdaj = performance.now(); zadnjic = zdaj; osnova = Math.min(osnova, zdaj - m.t);
      if (m.e === "p") return;
      if (m.e === "s") napis.textContent = "Povezano. Uživaj!";
      zadnji = Math.max(zadnji, osnova + m.t + ZAMIK, zdaj);
      setTimeout(() => izvedi(m), zadnji - zdaj);
    }
    function znova(){ if (conn) { const c = conn; conn = null; c.close(); } vsiGor(); clearTimeout(caka); caka = setTimeout(povezi, 4000); }
    function povezi(){
      if (!p || p.destroyed) {
        p = new Peer(MOZNOSTI); p.on("open", povezi);
        p.on("disconnected", () => { if (!p.destroyed) p.reconnect(); });
        p.on("error", e => { if (e.type === "peer-unavailable") { if (!/končal/.test(napis.textContent)) napis.textContent = "Harmonikar še ne igra. Čakam …"; znova(); } else if (!conn) { napis.textContent = "Povezava ni uspela. Poskušam znova …"; p.destroy(); znova(); } });
        return;
      }
      if (conn || !p.open) return;
      osnova = Infinity; zadnji = 0; zadnjic = performance.now();
      const c = conn = p.connect(PREDPONA + koda, {reliable:true});
      c.on("data", m => { if (conn === c) prejmi(m); });
      c.on("close", () => { if (conn === c) { if (!/končal/.test(napis.textContent)) napis.textContent = "Povezava je prekinjena. Poskušam znova …"; znova(); } });
    }
    setInterval(() => { if (conn && performance.now() - zadnjic > 15000) { napis.textContent = "Ni povezave. Poskušam znova …"; znova(); } }, 3000);
    povezi();
  }

  addEventListener("beforeunload", () => { if (peer) { poslji({e:"k"}); peer.destroy(); } });
  addEventListener("hashchange", () => location.reload());
  const m = /^#gledaj=([a-z0-9]{10})$/.exec(location.hash);
  if (m) gledaj(m[1]); else zacetniGumb();
}
