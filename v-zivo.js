"use strict";
/* Prenos v živo. Ne pošilja zvoka, ampak samo pritiske gumbov, smer meha in nastavitve;
   zvok zaigra harmonika pri gledalcu. Sporočila gredo prek Supabase Realtime (nastavitve.js). */
{
  const N = window.ZIVO || {}, ZAMIK = 300;                       // ms zaloge, da ritem ostane točen
  const vklopljen = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(N.url || "") && !!N.kljuc || !!N.preizkus;

  /* ===== Kanal (protokol Phoenix, ki ga uporablja Supabase Realtime) ===== */
  function odpriKanal(koda, {odprt, sporocilo, zaprt}){
    const tema = "realtime:frajton404-" + koda;
    const naslov = N.preizkus || N.url.replace(/\/$/, "").replace("https", "wss") + "/realtime/v1/websocket?vsn=1.0.0&apikey=" + encodeURIComponent(N.kljuc);
    let ws, st = 0, utrip = 0, konec = false, pridruzen = false, poskusov = 0;
    const p = (event, payload, topic = tema) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({topic, event, payload, ref:String(++st), join_ref:"1"})); };
    function povezi(){
      pridruzen = false; ws = new WebSocket(naslov);
      const tale = ws, cas = setTimeout(() => { if (!pridruzen) tale.close(); }, 10000);
      ws.onopen = () => {
        p("phx_join", {config:{broadcast:{ack:false, self:false}, presence:{key:"", enabled:false}, postgres_changes:[], private:false}});
        clearInterval(utrip); utrip = setInterval(() => p("heartbeat", {}, "phoenix"), 20000);
      };
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.topic !== tema) return;
        if (m.event === "phx_reply" && !pridruzen) {
          if (m.payload && m.payload.status === "ok") { pridruzen = true; poskusov = 0; clearTimeout(cas); odprt(); }
          else tale.close();
        } else if (m.event === "broadcast" && m.payload && m.payload.event === "h") sporocilo(m.payload.payload);
        else if (m.event === "phx_error" || m.event === "phx_close") tale.close();
      };
      ws.onclose = () => { clearTimeout(cas); clearInterval(utrip); if (konec) return; zaprt(++poskusov); setTimeout(() => { if (!konec) povezi(); }, Math.min(8000, 1000 * poskusov)); };
    }
    povezi();
    return {
      poslji: v => { if (pridruzen) p("broadcast", {type:"broadcast", event:"h", payload:v}); },
      zapri: () => { konec = true; p("phx_leave", {}); setTimeout(() => ws.close(), 200); }
    };
  }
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
  let kanal = null, gledalci = new Map(), utrip = 0, vrsta = [], izpust = 0, novi = new Set(), caka = 0;
  /* Brezplačni paket dovoli 100 sporočil/s, šteje pa vsaka dostava: več gledalcev = redkejši, večji paketi. */
  const razmik = () => Math.round(Math.min(1000, Math.max(40, (1 + gledalci.size) * 1000 / 40)));
  const oglas = g => Math.max(10000, g * (g + 1) * 100);          // kako pogosto se javi gledalec (ms)
  const zdajMs = () => Math.round(performance.now());
  const izprazni = () => { clearTimeout(izpust); izpust = 0; if (vrsta.length && kanal) kanal.poslji({b:vrsta.splice(0), i:razmik(), g:gledalci.size}); };
  function poslji(m, takoj){ if (!kanal) return; m.t = zdajMs(); vrsta.push(m); if (takoj) izprazni(); else if (!izpust) izpust = setTimeout(izprazni, razmik()); }
  function stej(){ const zdaj = performance.now(); for (const [k, t] of gledalci) if (zdaj - t > 2.5 * oglas(gledalci.size) + 5000) gledalci.delete(k); const s = $("zivoStevilo"); if (s) s.textContent = "Gledalcev: " + gledalci.size; }
  function koncaj(){
    window.oddaj = () => {}; clearInterval(utrip);
    if (kanal) { poslji({e:"k"}, true); kanal.zapri(); kanal = null; }
    gledalci.clear(); zacetniGumb();
  }
  function zacni(){
    let koda; try { koda = localStorage.getItem("harmonika-zivo"); } catch (e) {}
    if (!/^[a-z0-9]{10}$/.test(koda || "")) koda = naKodo();
    try { localStorage.setItem("harmonika-zivo", koda); } catch (e) {}
    vrstica.replaceChildren(el("span", {id:"zivoCaka", textContent:"Povezujem …"}));
    kanal = odpriKanal(koda, {
      odprt: () => { if (!$("zivoStevilo")) vZivo(koda); poslji({e:"s", za:"vsi", ...stanje()}, true); },
      sporocilo: v => {
        if (!v || !/^[a-z0-9]{10}$/.test(v.hej || "") || (gledalci.size > 500 && !gledalci.has(v.hej))) return;
        const nov = !gledalci.has(v.hej) || v.nov; gledalci.set(v.hej, performance.now()); stej();
        if (nov) { novi.add(v.hej); if (!caka) caka = setTimeout(() => { caka = 0; izprazni(); poslji({e:"s", za:[...novi], ...stanje()}, true); novi.clear(); }, 1200); }
      },
      zaprt: n => { const c = $("zivoCaka"); if (c && n >= 3) { kanal.zapri(); kanal = null; zacetniGumb("Povezava s strežnikom ni uspela. Preveri internet in poskusi znova."); } }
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
    clearInterval(utrip); utrip = setInterval(() => { poslji({e:"p"}, true); stej(); }, 5000);
  }
  const nastavitve = () => { if (kanal) setTimeout(() => poslji({e:"n", ...stanje()})); };
  document.addEventListener("change", nastavitve);
  $("tabelaS").addEventListener("click", nastavitve);
  function zacetniGumb(sporocilo){
    if (!vklopljen) { vrstica.replaceChildren(); return; }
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

    const jaz = naKodo(); let osnova = Infinity, zadnji = 0, zadnjic = 0, povezan = false, konec = false, k = null, zaloga = ZAMIK, stevilo = 0, zadnjiHej = 0;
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
      } else if (m.e === "k") { konec = true; povezan = false; vsiGor(); napis.textContent = "Harmonikar je končal. Hvala za poslušanje!"; }
    }
    function prejmi(m){
      if (!m || typeof m !== "object" || !Number.isFinite(m.t)) return;
      const zdaj = performance.now(); zadnjic = zdaj; osnova = Math.min(osnova, zdaj - m.t);
      if (m.e === "s") { if (m.za !== "vsi" && !(Array.isArray(m.za) && m.za.includes(jaz))) return; if (m.za === "vsi") zadnjiHej = performance.now() - oglas(stevilo) + Math.random() * 15000; povezan = true; konec = false; zadnji = 0; napis.textContent = "Povezano. Uživaj!"; }
      if (m.e === "p" || !povezan) return;
      zadnji = Math.max(zadnji, osnova + m.t + zaloga, zdaj);
      setTimeout(() => izvedi(m), zadnji - zdaj);
    }
    const hej = nov => { const z = performance.now(); if (z - zadnjiHej < (nov === "caka" ? 60000 : nov ? 4000 : oglas(stevilo))) return; zadnjiHej = z; k.poslji({hej:jaz, nov:!!nov}); };
    k = odpriKanal(koda, {
      odprt: () => { osnova = Infinity; povezan = false; if (!konec) napis.textContent = "Harmonikar še ne igra. Čakam …"; zadnjiHej = -1e9; hej(true); },
      sporocilo: v => {
        if (!v || !Array.isArray(v.b)) return;
        if (v.i >= 40 && v.i <= 1000) zaloga = Math.max(zaloga, 220 + v.i);
        if (v.g >= 0 && v.g <= 1000) stevilo = v.g;
        for (const m of v.b.slice(0, 200)) prejmi(m); if (!povezan && !v.b.some(m => m && m.e === "k")) hej(true); },
      zaprt: () => { povezan = false; vsiGor(); napis.textContent = "Ni povezave. Poskušam znova …"; }
    });
    setInterval(() => {
      if (povezan && performance.now() - zadnjic > 16000) { povezan = false; vsiGor(); napis.textContent = "Harmonikar trenutno ni povezan. Čakam …"; }
      hej(povezan ? false : "caka");
    }, 5000);
  }

  addEventListener("beforeunload", () => { if (kanal) poslji({e:"k"}, true); });
  addEventListener("hashchange", () => location.reload());
  const m = /^#gledaj=([a-z0-9]{10})$/.exec(location.hash);
  if (m && vklopljen) gledaj(m[1]);
  else { zacetniGumb(); if (m) vrstica.append(el("span", {textContent:"Prenos v živo trenutno ni na voljo."})); }
}
