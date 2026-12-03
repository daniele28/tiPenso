# tiPenso — riepilogo per Claude

Sito statico di una pagina: un grande bottone al centro avvia un testo che scorre in prospettiva nello spazio (stile film di fantascienza: "Ieri sono stato veramente bene con te… non vedo l'ora di passare altro tempo con te"), poi un finale con cuori al neon. Documentazione e conversazione in **italiano**.

Fonte: [README.md](README.md).

## Struttura

| Percorso | Cosa |
| --- | --- |
| `site/` | `index.html` (scene), `style.css` (animazioni), `script.js` (canvas di stelle e cuori, sequenza). HTML/CSS/JS puri: niente build, niente dipendenze, niente richieste di rete |
| `.github/workflows/pages.yml` | Copia `site/` nel repo **pubblico** `daniele28/tiPenso-app` (deploy key SSH, secret `SITE_DEPLOY_KEY`), servito da GitHub Pages: https://daniele28.github.io/tiPenso-app/ |
| `.claude/agents/` | Team di agenti (vedi sotto) |

## Regole

- Deve girare solo su GitHub: nessun server, database o servizio esterno.
- Ispirazione "stile fantascienza", ma niente loghi, musiche, font o frasi di film esistenti: testi e grafica nostri.
- Pensato per il telefono (verticale, iPhone Safari compreso); rispetta `prefers-reduced-motion`.
- Repo `daniele28/tiPenso` **privato** (decisione dell'utente). Nel repo pubblico `tiPenso-app` va solo il contenuto di `site/`, mai segreti.

## Comandi

```bash
npx --yes http-server site -p 8080 -c-1   # anteprima su http://localhost:8080
```

## Team di agenti

Definiti in `.claude/agents/`: `web-dev` (site/ e pubblicazione), `reviewer` (sola lettura), `tester` (prova nel browser, non modifica il sito). Flusso tipico: sviluppatore → tester → reviewer.

## Stato attuale (aggiornare a fine lavoro)

- Dicembre 2026: abbandonate prima l'app Flutter e poi la PWA con Supabase (restano nella storia git, commit `6e8feb0` e `713626a`). Ora c'è solo il sito statico in `site/`.
- Provato nel browser in formato telefono: bottone, introduzione, titolo, scorrimento, finale al neon, nessun errore in console. **Non provato su iPhone vero.**
- **Pubblicazione non ancora configurata:** repo `tiPenso-app`, deploy key, secret `SITE_DEPLOY_KEY`, GitHub Pages.
