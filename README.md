# Nemesis Tracker

Kleine statische GitHub-Pages-Seite fuer Warhammer-Nemesis-Figuren.

## Daten pflegen

Neue Nemesis:

1. Neue JSON-Datei in `data/` anlegen, z. B. `data/meine-nemesis.json`.
2. Datei in `data/index.json` unter `files` eintragen.
3. Seite committen und pushen.

Die Werte `hp`, `activations` und `apg` sind die Startwerte. Aenderungen per `+` und `-` gelten nur in der aktuellen Browser-Sitzung und sind nach Reload weg.

Optionale Felder wie `profile`, `protection`, `abilities` und `weapons` werden angezeigt, wenn sie vorhanden sind. Fehlende Felder werden einfach ausgelassen.

Minimalbeispiel:

```json
{
  "id": "meine-nemesis",
  "name": "Meine Nemesis",
  "faction": "Chaos",
  "role": "Nemesis",
  "hp": 12,
  "activations": 2,
  "apg": 3,
  "profile": {
    "Bew": "6 Zoll",
    "Kon": "2",
    "Basis": "32 mm",
    "Disz": "7+"
  },
  "protection": {
    "defense": "3",
    "save": "4+",
    "invulnerable": "5+",
    "armor": "Schwere Ruestung",
    "rules": [
      "Kurze Schutzregel"
    ]
  },
  "abilities": [
    {
      "name": "Faehigkeit",
      "text": "Kurzer Regeltext."
    }
  ],
  "weapons": [
    {
      "name": "Waffe",
      "type": "Nah",
      "attacks": "4",
      "hit": "3+",
      "damage": "3/5",
      "rules": [
        "Balanced"
      ]
    }
  ],
  "notes": "Kurzer Hinweis.",
  "companions": [
    {
      "id": "begleiter-1",
      "name": "Begleiter 1",
      "role": "Begleiter",
      "hp": 5,
      "activations": 1,
      "apg": 1
    }
  ]
}
```

## Lokal testen

Die Seite sollte ueber HTTP laufen, weil Browser `fetch()` bei lokalen Dateien blockieren koennen.

Wenn Node vorhanden ist, reicht z. B.:

```powershell
npx serve .
```

Oder mit Python:

```powershell
python -m http.server 8080
```

Dann im Browser `http://127.0.0.1:8080/` oeffnen.

## GitHub Pages aktivieren

1. Neues Repository auf GitHub anlegen.
2. Diese Dateien in das Repository committen und pushen.
3. In GitHub: `Settings` -> `Pages`.
4. Unter `Build and deployment` als Source `Deploy from a branch` waehlen.
5. Branch `main` und Ordner `/root` auswaehlen.
6. Speichern und kurz warten.

Die Seite ist danach unter `https://DEIN-NAME.github.io/REPO-NAME/` erreichbar.
