# tiPenso 💌

Un sito di una pagina: un grande bottone al centro avvia un messaggio che scorre nello spazio
e finisce con un'animazione di cuori al neon. Si sente un battito del cuore, generato dal
browser con la Web Audio API (nessun file audio): pieno all'inizio, più leggero nel finale.

Il sito è nella cartella `docs/` (HTML, CSS e JavaScript puri) ed è servito da GitHub Pages:

**https://daniele28.github.io/tiPenso/**

Una copia del primo messaggio resta in `docs/ieri/`: **https://daniele28.github.io/tiPenso/ieri/**

## Metterlo online (una volta sola)

1. Il repo deve essere **pubblico** (con un account GitHub gratuito Pages non funziona sui repo privati):
   *Settings → General → Danger Zone → Change visibility → Public*.
2. *Settings → Pages → Build and deployment → Source*: **Deploy from a branch**,
   branch `main`, cartella **`/docs`** → Save.

Dopo un minuto il sito è online. Ogni push su `main` lo aggiorna da solo.

## Cambiare il testo

- Messaggio che scorre: `docs/index.html`, sezione "Il testo che scorre".
- Frase finale: `docs/index.html`, sezione "Il finale al neon".
- Se il testo diventa molto più lungo, alza `--crawl-duration` in `docs/style.css`.
- Velocità del battito: `--beat` in `docs/style.css` e `BEAT` in `docs/script.js` (vanno tenuti uguali).

Per vederlo sul PC basta aprire `docs/index.html` nel browser.
