# Frajton 404

Virtualna frajtonarica za igranje v brskalniku, tudi v živo pred gledalci.
Izdelal M.V. (1. demo verzija)

**Igraj:** https://spmarko.github.io/harmonikaPlayer/

## Igranje v živo

1. Odpri stran, klikni **Igram v živo** in **Kopiraj povezavo**.
2. Povezavo pošlji gledalcem. Ti enkrat kliknejo **Klikni za zvok** in gledajo.
3. Zavihek pusti odprt, dokler igraš. **Končaj** prenos ustavi. Povezava ostane ista tudi naslednjič.

## Kako dela

- Prenašajo se samo pritiski gumbov, smer meha in nastavitve, ne zvok. Zvok zaigra gledalčeva stran.
- Povezava gre neposredno med brskalniki (WebRTC, knjižnica PeerJS). Javni strežnik PeerJS ju samo poveže.
- Ker je povezava neposredna, si igralec in gledalci lahko vidijo naslov IP.
- V strogih službenih omrežjih WebRTC včasih ne dela.
- Svoj strežnik PeerJS nastaviš z `window.PEER_MOZNOSTI = {host, port, path}` pred `v-zivo.js`.

## Datoteke

| Datoteka | Vsebina |
|---|---|
| `index.html` | harmonika |
| `v-zivo.js` | prenos v živo |
| `vzorci.json` | zvoki |
| `peerjs.min.js` | PeerJS 1.5.5, licenca MIT |

## Viri zvokov

- Melodija: posnetki lastne frajtonarice.
- Basi in akordi: La Melodiosa 1.0, Petri Pohjanmies (2026), CC BY, prek https://github.com/gilsag/Accordion-Tools, prirejeno (obrezano, mono, zanka).
