# tiPenso 💌

Un sito di una pagina: un grande bottone al centro. Premendolo parte un messaggio che scorre
nello spazio, in stile film di fantascienza ("Ieri sono stato veramente bene con te…"), e alla
fine si accende un'animazione di cuori al neon.

Gira solo su GitHub: nessun server, nessun database, nessuna chiave da gestire oltre a quella
di pubblicazione.

## File

| Percorso | Cosa |
| --- | --- |
| `site/index.html` | Le scene: bottone, introduzione, titolo, testo che scorre, finale |
| `site/style.css` | Grafica e animazioni (scorrimento in prospettiva, cuore e scritta al neon) |
| `site/script.js` | Stelle e cuori al neon su canvas, sequenza delle scene |
| `.github/workflows/pages.yml` | Copia `site/` nel repo pubblico `tiPenso-app`, servito da GitHub Pages |

Il testo del messaggio si cambia in `site/index.html` (sezione "Il testo che scorre") e la frase
finale nella sezione "Il finale al neon". Se il testo diventa molto più lungo, alza
`--crawl-duration` in `site/style.css`.

C'è un tasto "Salta ›" durante lo scorrimento e "Rivedi ↺" alla fine. Chi ha attivato
"riduci movimento" sul telefono vede il testo fermo e poi il finale.

## Provarlo sul PC

```powershell
npx --yes http-server site -p 8080 -c-1
```
Poi apri http://localhost:8080 (oppure apri direttamente `site/index.html` nel browser).

## Pubblicazione (una volta sola)

Il codice resta in questo repo **privato**. Con un account GitHub gratuito Pages funziona solo
su repo pubblici, quindi il workflow copia i file di `site/` in un secondo repo pubblico,
`tiPenso-app`, che li mette online.

1. Su GitHub crea un repo **pubblico** e vuoto chiamato `tiPenso-app` (senza README).
   Se scegli un altro nome, crea in questo repo la variabile `SITE_REPO` = `daniele28/<nome>`.
2. Crea una chiave SSH usata solo per pubblicare (fuori dal repo, senza passphrase):
   ```powershell
   New-Item -ItemType Directory -Force "$env:USERPROFILE\.tipenso"
   ssh-keygen -t ed25519 -N '""' -C tipenso-deploy -f "$env:USERPROFILE\.tipenso\site_deploy_key"
   ```
3. Nel repo **`tiPenso-app`**: *Settings → Deploy keys → Add deploy key*, incolla il contenuto di
   `site_deploy_key.pub` e spunta **Allow write access**.
4. In questo repo **`tiPenso`**: *Settings → Secrets and variables → Actions → Secrets* →
   `SITE_DEPLOY_KEY` = contenuto di `site_deploy_key` (la chiave privata, tutto il file).
5. *Actions → Pubblica sito → Run workflow*. Al termine il repo `tiPenso-app` contiene il sito.
6. Nel repo **`tiPenso-app`**: *Settings → Pages → Build and deployment → Source*:
   **Deploy from a branch**, branch `main`, cartella `/ (root)`. Dopo un minuto è online.

Il link da mandare è `https://daniele28.github.io/tiPenso-app/`. Da lì in poi ogni push su
`main` che tocca `site/` ripubblica da solo.

Nota: il sito è pubblico per chi ha il link (non è indicizzato dai motori di ricerca, ma
chiunque lo riceva può aprirlo).
