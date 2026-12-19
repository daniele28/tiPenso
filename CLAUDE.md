# tiPenso — riepilogo per Claude

Sito statico di una pagina: un grande bottone al centro avvia un testo che scorre in prospettiva nello spazio (stile film di fantascienza: "Ieri sono stato veramente bene con te… non vedo l'ora di passare altro tempo con te"), poi un finale con cuori al neon. Documentazione e conversazione in **italiano**.

## Struttura

- `docs/`: `index.html` (scene), `style.css` (animazioni), `script.js` (canvas di stelle e cuori, sequenza). HTML/CSS/JS puri: niente build, dipendenze o richieste di rete.
- `docs/ieri/`: copia identica del primo messaggio ("Ieri…"), online su https://daniele28.github.io/tiPenso/ieri/. Ogni pagina nuova è una cartella in `docs/` con percorsi relativi.
- Pubblicazione: GitHub Pages, "Deploy from a branch" `main` / `/docs` → https://daniele28.github.io/tiPenso/. Nessun workflow.
- Team di agenti come PainProof e drivePezzotto, ridotto al sito statico: organigramma e perimetri in `.claude/team/ORGANIGRAMMA.md`, agenti in `.claude/agents/`. `team-leader` (sessione principale, `claude --agent team-leader`) e `innovatore` alla pari; il leader guida la grafica (`graf-ux`, `graf-visual`) e tre capi: `capo-sito` (`sito-scene`, `sito-effetti`; unico che modifica `docs/`), `capo-qualita` (`tester-blando`, `tester-rigoroso`), `capo-review` (`rev-logica`, `rev-pubblicazione`). Proposte e mockup in `.claude/team/proposte/` e `.claude/team/grafica/` (fuori da `docs/`, così non vanno online). Agent team attivati in `.claude/settings.json`.

## Regole

- Deve restare semplicissimo e girare solo su GitHub Pages: nessun server, database, workflow o servizio esterno.
- Stile "fantascienza" ma niente loghi, musiche, font o frasi di film esistenti.
- Pensato per il telefono (iPhone Safari compreso); rispetta `prefers-reduced-motion`.
- Il repo è pubblico (necessario per Pages con account gratuito): niente segreti o dati personali nel repo.
- Le sorprese restano sorprese: in file tracciati e messaggi di commit si descrivono le pagine in modo vago, senza svelare finali o meccaniche. Le bozze in `.claude/team/grafica/` sono in `.gitignore`.
- Commit: il leader li fa senza chiedere. Push/merge su `main` (pubblica il sito): chiedere sempre.

## Stato attuale (aggiornare a fine lavoro)

- Dicembre 2026: dopo app Flutter e PWA con Supabase (nella storia git), resta solo il sito in `docs/`.
- Battito del cuore con Web Audio API (nessun file): 70 bpm da quando si preme il bottone, sfuma all'inizio dello scorrimento, 56 bpm leggero nel finale. Velocità: `--beat` in style.css e `BEAT` in script.js, da tenere uguali.
- Il finale parte quando il fondo del testo scende sotto il 17% dell'altezza (`checkCrawlEnd()`), circa 25 s dopo l'inizio dello scorrimento su telefono.
- Verificato da web-dev e tester in Chrome headless (375x812 e 1280x800), console pulita. **Non provato su iPhone vero:** suono col silenzioso attivo (sbloccato solo da iOS 17), volume dalle casse, ripresa dopo blocco schermo.
- 19 dicembre 2026: pagina attuale copiata in `docs/ieri/` per lasciare spazio a una pagina nuova (ancora da fare); team riorganizzato, tolti backend, infra, sicurezza, bug, `graf-dati`, `rev-contratti` e i vecchi `web-dev`/`tester`/`reviewer`.
- 19 dicembre 2026: nuova pagina principale in `docs/` ("Casinò del Polo Nord", pixel art anni '90 con Babbo Natale e carte, musica chiptune con Web Audio, pagina `noindex`). Dettagli e bozze solo in locale (`.claude/team/grafica/`, ignorata da git). Provata in Chrome headless (375x812, 1280x800, movimento ridotto). Da sistemare: testi piccoli col telefono in orizzontale e su 320x568. Non provata su iPhone vero (musica col silenzioso, muto, ripresa dopo blocco).
- Online dal 3 dicembre 2026: repo pubblico, Pages "Deploy from a branch" (build_type legacy) su `main` / `/docs`.
