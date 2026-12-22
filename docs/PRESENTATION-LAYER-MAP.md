# Mappa preliminare del presentation layer V2

## Flusso

```text
stato globale e navigazione
  src/scratchlite.jsx
        ↓
controller/hook di dominio
  useNodeHandlers, useScratchHandlers, useShopHandlers,
  useEventHandlers, useNailHandlers, useItemHandlers
        ↓
view
  CombatView, ScratchCardView, MapBoard, ShopView, EventView
        ↓
primitive
  Btn, HUD, NailSidebar, TicketHeader, TicketThumb,
  ScratchCell, DialogueBox, Tooltip
        ↓
token, animazioni e asset
  theme.js, styles.js, animations.js, registry.js,
  WEBP/PNG, ASCII, emoji, WebAudio
```

## Dimensioni e accoppiamenti principali

| Modulo | Righe | Stili inline osservati | Rischio |
|---|---:|---:|---|
| `scratchlite.jsx` | ~1.800 | pochi | stato e percorso tra le schermate |
| `components/kit/` | — | — | pezzi comuni: bottoni, finestre, carta, foil, inclinazione |
| `ScratchCardView.jsx` | ~730 | pochi | regole, canvas e feedback della grattata |
| `CombatView.jsx` | ~870 | pochi | controller combat, timing, audio e view |
| `EventView.jsx` | ~330 | — | testi e scelte dei personaggi (la scena è `event/EventStage.jsx`) |
| `ShopView.jsx` | ~200 | — | cosa vende il tabaccaio (la scena è `shop/ShopDesk.jsx`) |

## Confine proposto per il pilot

```text
CombatController
  stato del turno, comandi, esiti deterministici, callback V2
        ↓ contratto esplicito
CombatScene
  geometria fissa 640×360 e sole primitive V3
        ↓
Pixel primitives + sprite originali
```

Non è previsto un grande refactor preventivo. Il controller verrà estratto solo
quanto basta per rendere la nuova scena sostituibile e confrontabile.

