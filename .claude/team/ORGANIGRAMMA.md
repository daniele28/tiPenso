# Organigramma e protocollo del team tiPenso

Questo file non è un agente: è il riferimento comune che ogni agente legge.

Stessa impostazione di PainProof e drivePezzotto, ridotta a quello che serve a un sito statico
(HTML, CSS e JS puri in `docs/`) servito da GitHub Pages. Niente backend, database, app,
workflow o servizi esterni: per questo non ci sono i team backend, mobile/frontend app,
infrastruttura, sicurezza e caccia ai bug, né `graf-dati` e `rev-contratti`. Quello che restava
utile di sicurezza e infrastruttura (repo pubblico, percorsi su Pages) è passato a `rev-pubblicazione`.

```
                 UTENTE
                   │  (decide alla pari con entrambi)
        ┌──────────┴───────────┐
   team-leader  ◄──────►  innovatore        ← stesso livello
        │  (crea il team, assegna i task ai capi)
        ├── team grafica    → graf-ux, graf-visual        (guidato direttamente dal leader)
        ├── capo-sito       → sito-scene, sito-effetti
        ├── capo-qualita    → tester-blando (N copie), tester-rigoroso
        └── capo-review     → rev-logica, rev-pubblicazione
```

## Livelli

| Livello | Chi | Come gira | Come comunica |
| --- | --- | --- | --- |
| 0 | `team-leader` | Sessione principale (`claude --agent team-leader`), lead dell'agent team | Con l'utente, con `innovatore` e con i capi (`SendMessage`), lista task condivisa |
| 0 | `innovatore` | Teammate creato dal leader **oppure** sessione propria (`claude --agent innovatore`) | Con l'utente, il leader e qualsiasi capo; scrive le proposte in `.claude/team/proposte/` |
| 1 | 3 capi | Teammate dell'agent team, in parallelo | **Direttamente tra loro** con `SendMessage` (per nome), lista task condivisa con dipendenze |
| 2 | specialisti (anche i grafici, il cui capo è `team-leader`) | Subagent lanciati dal proprio capo (più d'uno nello stesso messaggio = in parallelo) | Solo con il proprio capo: il report finisce con **Domande** e il capo le gira a chi sa rispondere, poi riprende lo specialista con `SendMessage` al suo id |

Per lavori piccoli (cambiare una frase, un colore) il leader può lanciare un solo capo o lavorare
con un solo specialista: il team serve quando il lavoro è grande, non va usato tutto per forza.

## Protocollo tra capi

1. **Chiedi direttamente a chi sa.** Esempi: `capo-qualita` → `capo-sito` "su iPhone piccolo il testo finale esce dallo schermo, chi lo prende?"; `capo-review` → `capo-sito` "questo timer resta attivo dopo Rivedi".
2. **Avvisa chi è toccato.** Chi cambia la sequenza delle scene, i nomi degli id/classi usati da `script.js`, il battito (`--beat` / `BEAT`) o aggiunge una pagina, lo scrive subito agli altri capi.
3. **Rispondi presto e in modo verificabile**: file:riga, passo per riprodurre, o "non lo so, chiedi a X".
4. **Grafica**: dipende dal `team-leader`. `capo-sito` chiede chiarimenti su mockup e specifiche al leader; `innovatore` chiede schermate al leader (con `SendMessage` o nella sezione "Richiesta grafica" della proposta).
5. **Al leader solo**: decisioni sui contenuti e sul tono, conflitti tra team, cambi di perimetro, cose che servono all'utente.
6. **Lista task condivisa**: un solo proprietario per task; usa le dipendenze ("prova" dipende da "modifica"); segna completato solo dopo aver verificato.
7. **Messaggi brevi**: oggetto chiaro, cosa ti serve, entro quando ti blocca.

## Perimetri (chi può modificare cosa)

| Team | Può modificare | Sola lettura |
| --- | --- | --- |
| sito | `docs/` (tutte le pagine), `README.md` per le istruzioni visibili | resto |
| qualità, review | nulla nel repo; prove solo nello scratchpad | tutto |
| team-leader | `CLAUDE.md`, `.claude/agents/`, `.claude/team/` (tranne proposte e grafica), `.claude/launch.json`, `.claude/settings.json` | tutto |
| innovatore | `.claude/team/proposte/` | tutto |
| grafica (sotto team-leader) | `.claude/team/grafica/` | tutto |

Proposte e mockup stanno fuori da `docs/` apposta: tutto quello che è in `docs/` finisce online.
Dentro un team il capo assegna file diversi a specialisti diversi: due agenti non toccano mai lo
stesso file in parallelo.

## Regole che valgono per tutti

- Solo GitHub Pages ("Deploy from a branch" `main` / `/docs`): nessun server, database, workflow, build, dipendenza, font o script da internet. Ogni pagina funziona anche aperta dal disco.
- Più pagine = più cartelle in `docs/` (es. `docs/ieri/index.html`), con percorsi **relativi**: il sito vive in `https://daniele28.github.io/tiPenso/`, non alla radice del dominio.
- Telefono prima di tutto (iPhone Safari compreso), `prefers-reduced-motion` rispettato.
- Stile fantascienza ma tutto nostro: niente loghi, musiche, font o frasi di film esistenti.
- Il repo è pubblico: niente segreti, nomi veri, numeri, foto o dati personali.
- Nessuno fa commit, push o cambia le impostazioni di GitHub: lo decide l'utente.

## Report standard di ogni specialista

1. Cosa ho fatto (file cambiati o aree esaminate).
2. Verifica (comandi ed esito).
3. Problemi trovati: gravità, file:riga, scenario, proposta.
4. **Domande**: per il mio capo o per altri team (indica quale).
5. **Da girare a**: team giusto + brief di una riga.
