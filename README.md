# Meeting Timer

Ein minimalistischer, dunkler **Meeting-Timer als Progressive Web App (PWA)** — optimiert für Smartphones und Tablets auf dem Konferenztisch, vollständig offline-fähig und ohne externe Abhängigkeiten.

## Features

- **Zwei Timer-Modi:**
  - **Dauer-Modus:** Schnellwahl-Presets (`5m` bis `60m`), `±1m`/`±5m`-Stepper sowie exakte freie Eingabe (`Std : Min : Sek`).
  - **Ziel-Uhrzeit-Modus:** Timer bis zu einer festen Uhrzeit (z. B. `14:30`) inkl. automatisch berechneter Viertelstunden-Schnellwahlchips und Live-Dauer-Vorschau.
- **Drei Anzeige-Modi gegen Sekunden-Ablenkung (per Tippen auf den Ring oder Einstellungen):**
  - **Ruhig *(Standard)*:** Zeigt nur ganze Minuten (`19 MIN`) ohne Sekunden-Flackern und ohne blinkende Indikatoren — schaltet erst in der letzten Minute automatisch auf Sekunden um.
  - **Präzise:** Durchgängig sekundengenaue Anzeige (`19:59`) mit laufender Ring-Spitze.
  - **Zen:** Maximale Ruhe — zeigt im laufenden Betrieb nur den Fortschrittsring und die feste Ziel-Uhrzeit (`14:30`).
- **Smartphone-first Lesbarkeit:**
  - Präzisions-Fortschrittsring mit proportional skalierten, tabellarischen Ziffern (`tabular-nums`) und Live-Endzeit (`Ende HH:MM`).
  - Dediziertes **2-Spalten-Querformat-Layout** für Smartphones, die quer auf dem Tisch liegen.
  - Fokus-Modus blendet unwichtige Bedienelemente im laufenden Betrieb sanft aus.
- **Dynamische Zeit-Stimmung:**
  - Ruhiges Eisblau/Indigo → warmes Amber im Endspurt → gedämpftes Korallenrot bei Überzug.
- **Meeting-Komfort:**
  - Optionales Sitzungsthema direkt über dem Timer (z. B. *„Gruppenarbeit: Konzept“*).
  - Spontanes Verlängern (`+1 Min` / `+5 Min`) während des Laufens oder im Überzug.
  - **Überzug-Tracking (`+00:01`)** umschaltbar.
  - **Sanfter Web-Audio-Gong** bei Ablauf und optionaler Vorwarnton (komplett offline synthetisiert).
  - **Screen Wake Lock** hält das Display während eines laufenden Timers automatisch wach.
  - Zeitstempel-basiert & im `localStorage` gespeichert (läuft auch nach Tab-Wechsel oder Reload sekundengenau weiter).
  - Tastaturkürzel am Desktop: `Leertaste` (Start/Pause), `V` (Ansicht wechseln), `R` (Reset), `M` (Ton), `F` (Vollbild).

## Lokal starten

```bash
npm install
npm run dev
```

Produktions-Build (inkl. Service Worker & Web App Manifest):

```bash
npm run build
npm run preview
```

## Installation als PWA (Smartphone & Tablet)

Sobald das Projekt über **GitHub Pages** (HTTPS) veröffentlicht ist:

- **iOS / iPadOS (Safari):** URL öffnen → *Teilen* → **Zum Home-Bildschirm**.
- **Android (Chrome):** URL öffnen → Menü → **App installieren** / **Zum Startbildschirm hinzufügen**.

## GitHub Pages Deployment

Der Workflow in `.github/workflows/deploy.yml` baut und veröffentlicht die PWA automatisch bei jedem Push auf `main`. Einmalig in den Repository-Einstellungen unter **Settings → Pages → Source** auf **GitHub Actions** stellen.

## Tech Stack

- Vite + React + TypeScript
- Tailwind CSS v4
- `vite-plugin-pwa` (Workbox Offline-Caching)
- Web Audio API & Screen Wake Lock API
