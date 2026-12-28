# Contao Standard Theme (MSTUDiO)

Modulares Starter-Theme für **Contao 5.7 LTS** (Managed Edition) — mobile-first, barrierefrei (WCAG 2.1 AA / BITV 2.0 / BFSG), cookiefrei, ohne externe Dienste und ohne Build-Kette.

---

## Voraussetzungen

| Tool | Version |
|---|---|
| [DDEV](https://ddev.com) | ≥ 1.23 (`project_tld: localhost`) |
| Docker | aktuell |
| PHP | 8.4 (via DDEV) |
| Composer | 2 |

## Installation

```bash
git clone https://github.com/mstudio-dev/contao-standard-theme.git <projekt>
cd <projekt>
ddev config --project-name=<projekt>
ddev start
ddev composer install
ddev exec php vendor/bin/contao-console cache:clear
```

Backend: `https://<projekt>.localhost/contao`  
Frontend: `https://<projekt>.localhost`

---

## Projektstruktur

```
├── config/
│   └── services.yaml                   # Autowiring für App\ (u. a. LeerzeichenListener)
├── files/theme/
│   ├── css/
│   │   ├── 01-tokens.css               # Design Tokens (Hex-Farben, Spacing, Breakpoints)
│   │   ├── 02-framework.css            # Reset, Typografie, Container, Grid
│   │   ├── 03-components.css           # Buttons, Forms, Nav, Cards, Alerts, Modal
│   │   ├── 04-utilities.css            # Redakteurs-Utilities
│   │   ├── 05-accessibility.css        # Skip-Links, Fokus, Reduced-Motion, Print
│   │   ├── 06-mstudio-bausteine.css    # Nach-oben, Daumenleiste, Lightbox, Rückblick
│   │   └── custom.css                  # ← Nur :root-Variablen, Brand-Overrides (Hex)
│   ├── img/
│   │   └── sprite.svg                  # SVG-Icon-Sprite (Heroicons, kein Font Awesome)
│   └── js/
│       ├── a11y.js                     # Accessibility-Helfer
│       ├── dropdown.js                 # Accessible Dropdown (Keyboard + ARIA)
│       ├── modal.js                    # Accessible Modal (Fokus-Trap + ARIA)
│       ├── nach-oben.js                # Barrierearmer „Nach oben“-Knopf
│       ├── daumenleiste.js             # Mobile Daumenleiste & Menü-Panel
│       └── lightbox.js                 # Native <dialog>-Lightbox mit Touch-Wischen
├── src/
│   ├── Leerzeichen.php                 # Regeln für Redaktions-Textbereinigung
│   └── EventListener/
│       └── LeerzeichenListener.php     # Automatische Bereinigung beim Speichern + Hinweis
├── templates/
│   ├── error/
│   │   └── service_unavailable.html.twig   # Eigenständige globale Wartungsseite (5.7)
│   ├── page/
│   │   └── ms_layout.html.twig             # Page Layout — Slots, Daumenleiste, Nach-oben
│   ├── content_element/
│   │   ├── html--skiplinks.html.twig       # Theme-Inhaltselement: Skip-Links
│   │   ├── html--jsonld-org.html.twig      # Theme-Inhaltselement: JSON-LD
│   │   ├── ce_text_variants.html.twig      # Snippet-Referenz für Redakteure
│   │   └── README.md                       # Redakteurs-Quickstart
│   ├── mod_article.html.twig               # Artikel-Wrapper mit .inside
│   └── mod_eventlist_rueckblick.html.twig  # Zugeklappter Termin-Rückblick (<details>)
├── composer.json
└── .ddev/config.yaml
```

---

## CSS-Architektur & Markenfarben

Kein Build-Schritt. Alle CSS-Dateien werden in fester Reihenfolge über `ms_layout.html.twig` mit `@layer` geladen:

```
01-tokens → 02-framework → 03-components → 04-utilities → 05-accessibility → 06-mstudio-bausteine → custom.css
```

Markenfarben werden **als Hex-Werte** ausschließlich in `files/theme/css/custom.css` überschrieben:

```css
@layer custom {
  :root {
    --color-primary:        #1e6f43;
    --color-primary-hover:  #175835;
    --color-primary-active: #114328;
    --logo-height:          55px;
  }
}
```

Kontrast immer prüfen (WCAG AA: Text ≥ 4,5:1, UI ≥ 3:1), z. B. über [myndex.com/APCA](https://www.myndex.com/APCA/) oder die Browser-DevTools.

---

## Integrierte MSTUDiO-Bausteine

| Baustein | Dateien | Besonderheiten |
|---|---|---|
| **„Nach oben“-Knopf** | `ms_layout.html.twig`, `nach-oben.js`, `06-mstudio-bausteine.css` | Ziel `<span id="seitenanfang" tabindex="-1">` vor dem Skip-Link; sichtbarer Text; per `opacity` ausgeblendet, damit per Tastatur erreichbar; `prefers-reduced-motion` |
| **Mobile Daumenleiste** | `ms_layout.html.twig`, `daumenleiste.js`, `06-mstudio-bausteine.css` | 3 Hauptziele über Seiten-Aliase (`link_url::…`) + Menü-Panel von unten; Umschaltpunkt (Standard `80rem`) je Projekt messen; ohne JS 3 Spalten |
| **Native `<dialog>`-Lightbox** | `lightbox.js`, `06-mstudio-bausteine.css` | Greift automatisch auf Contao-`data-lightbox`-Links; Touch-Wischen (`touch-action: pan-y pinch-zoom`), Tastatur, Vorladen, Fokus-Rückgabe |
| **Termin-Rückblick** | `mod_eventlist_rueckblick.html.twig`, `06-mstudio-bausteine.css` | Natives `<details>` ohne JS; blendet sich ohne Einträge und auf Detailseiten automatisch aus; zweispaltig ab `48rem` |
| **Globale Wartungsseite** | `templates/error/service_unavailable.html.twig` | Eigenständiges HTML mit Inline-CSS für `contao:maintenance-mode on` (keine Abhängigkeiten im Wartungsfall) |
| **Textbereinigung** | `src/Leerzeichen.php`, `src/EventListener/LeerzeichenListener.php`, `config/services.yaml` | Entfernt beim Speichern Mehrfach-Leerzeichen (`&nbsp;`), leere Absätze und Word-Kommentare („Das Web ist nicht aus Papier“) inkl. Redaktions-Hinweis |

---

## Backend-Einrichtung (Erstinstallation)

1. **Design → Theme → Seitenlayouts → Neu** → Template `ms_layout` wählen.
2. **Design → Theme → Inhaltselemente → Neu**:
   - `html--skiplinks` → Slot `before` (erstes Element)
   - `html--jsonld-org` → Slot `head_meta` (Daten anpassen)
3. `files/theme/css/custom.css`: Primärfarbe (Hex) und Logo-Maße eintragen.
4. Daumenleisten-Aliase in `ms_layout.html.twig` (`index`, `aktuelles`, `termine`) ans Projekt anpassen (oder Block `daumenleiste` im Kind-Template überschreiben).
5. Cache leeren: `ddev exec php vendor/bin/contao-console cache:clear`

---

## Deploy-Checkliste

- [ ] `ddev exec php vendor/bin/contao-console cache:clear`
- [ ] Keine Cookies, keine externen Fonts/Tracker/CDNs
- [ ] Skip-Link sichtbar beim ersten Tab, „Nach oben“-Fokus landet auf `#seitenanfang`
- [ ] Umschaltpunkt Daumenleiste ↔ Desktop-Navigation gemessen (Logo läuft nie unter Navigation)
- [ ] Lightbox-Wischen & Tastaturbedienung geprüft
- [ ] Kontrast der Hex-Markenfarben im Hell- und Dunkelmodus geprüft
- [ ] Lighthouse Mobile: Performance ≥ 90 · Accessibility ≥ 95 · SEO ≥ 90

---

## Lizenz

LGPL-3.0-or-later
