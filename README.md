# Frajton 404

Virtualna frajtonarica za igranje v brskalniku, tudi v živo pred gledalci.
Izdelal M.V. (1. demo verzija)

**Igraj:** https://spmarko.github.io/harmonikaPlayer/

## Igranje v živo

1. Odpri stran, klikni **Igram v živo** in **Kopiraj povezavo**.
2. Povezavo pošlji gledalcem. Ti vpišejo ime, enkrat kliknejo **Klikni za zvok** in gledajo.
3. Zavihek pusti odprt, dokler igraš. **Končaj** prenos ustavi. Povezava ostane ista tudi naslednjič.

## Kako dela

- Prenašajo se samo pritiski gumbov, smer meha in nastavitve, ne zvok. Zvok zaigra gledalčeva stran.
- Pritiski gumbov gredo prek Supabase Realtime (varna spletna povezava). Zvok zaigra harmonika pri gledalcu.
- Harmonikar vidi seznam gledalcev (ime, sistem in brskalnik naprave, čas gledanja) in njihove odzive. Seznam se nikamor ne shrani.
- Naslov projekta in **javni** ključ Supabase vpišeš v `nastavitve.js`. Brez njiju je prenos v živo skrit. Tajnega ključa ne vpisuj nikoli.

## Datoteke

| Datoteka | Vsebina |
|---|---|
| `index.html` | harmonika |
| `v-zivo.js` | prenos v živo |
| `vzorci.json` | zvoki |
| `nastavitve.js` | naslov in javni ključ projekta Supabase |

## Viri zvokov

- Melodija: posnetki lastne frajtonarice.
- Basi in akordi: La Melodiosa 1.0, Petri Pohjanmies (2026), CC BY, prek https://github.com/gilsag/Accordion-Tools, prirejeno (obrezano, mono, zanka).
