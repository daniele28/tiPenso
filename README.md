# tiPenso 💌

Un sito di una pagina in pixel art anni '90: al **Casinò del Polo Nord** Babbo Natale ti invita
al suo tavolo per giocarti il regalo di Natale. Il gioco parte col bottone "Siediti al tavolo";
in sottofondo una musichetta da casinò in chiptune, generata dal browser con la Web Audio API
(nessun file audio), con il tasto per silenziarla in alto a destra.

Il sito è nella cartella `docs/` (HTML, CSS e JavaScript puri) ed è servito da GitHub Pages:

**https://daniele28.github.io/tiPenso/**

Il primo messaggio (testo che scorre nello spazio e cuori al neon) resta in `docs/ieri/`: **https://daniele28.github.io/tiPenso/ieri/**

## Metterlo online (una volta sola)

1. Il repo deve essere **pubblico** (con un account GitHub gratuito Pages non funziona sui repo privati):
   *Settings → General → Danger Zone → Change visibility → Public*.
2. *Settings → Pages → Build and deployment → Source*: **Deploy from a branch**,
   branch `main`, cartella **`/docs`** → Save.

Dopo un minuto il sito è online. Ogni push su `main` lo aggiorna da solo.

## Cambiare il testo

- Pagina principale: struttura in `docs/index.html`, stile in `docs/style.css`, battute, sequenza e musica in `docs/script.js`.
- Primo messaggio: `docs/ieri/` (vedi le istruzioni nei suoi file).

Per vederlo sul PC basta aprire `docs/index.html` nel browser.
