# tiPenso — riepilogo per Claude

Sito statico di una pagina: un grande bottone al centro avvia un testo che scorre in prospettiva nello spazio (stile film di fantascienza: "Ieri sono stato veramente bene con te… non vedo l'ora di passare altro tempo con te"), poi un finale con cuori al neon. Documentazione e conversazione in **italiano**.

## Struttura

- `docs/`: `index.html` (scene), `style.css` (animazioni), `script.js` (canvas di stelle e cuori, sequenza). HTML/CSS/JS puri: niente build, dipendenze o richieste di rete.
- Pubblicazione: GitHub Pages, "Deploy from a branch" `main` / `/docs` → https://daniele28.github.io/tiPenso/. Nessun workflow.
- `.claude/agents/`: `web-dev` (docs/), `tester` (prova nel browser, non modifica), `reviewer` (sola lettura). Flusso: sviluppatore → tester → reviewer.

## Regole

- Deve restare semplicissimo e girare solo su GitHub Pages: nessun server, database, workflow o servizio esterno.
- Stile "fantascienza" ma niente loghi, musiche, font o frasi di film esistenti.
- Pensato per il telefono (iPhone Safari compreso); rispetta `prefers-reduced-motion`.
- Il repo è pubblico (necessario per Pages con account gratuito): niente segreti o dati personali nel repo.

## Stato attuale (aggiornare a fine lavoro)

- Dicembre 2026: dopo app Flutter e PWA con Supabase (nella storia git), resta solo il sito in `docs/`.
- Provato nel browser in formato telefono, nessun errore. **Non provato su iPhone vero.**
- Online dal 3 dicembre 2026: repo pubblico, Pages "Deploy from a branch" (build_type legacy) su `main` / `/docs`.
