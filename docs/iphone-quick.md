# iPhone: schnell übersetzen und Vokabeln speichern

Zwei Wege, beide nutzen dieselbe Übersetzung (Claude Sonnet, Mexikanisches Spanisch).
Gespeichert wird nur, wenn du es bestätigst.

## A. Web-App auf dem Home-Bildschirm

1. In Safari die Chingón-Seite öffnen und einloggen.
2. Teilen → „Zum Home-Bildschirm“.
3. Das Icon öffnet direkt den Schnellübersetzer (`/quick`): Wort eintippen, „¡Dale!“, dann „Guardar“.

## B. Kurzbefehl (Siri, Teilen-Menü, Action-Button)

### Einmalig: Token anlegen

1. Im Web unter **Perfil → iPhone-Kurzbefehl** auf „Crear“ tippen.
2. Token kopieren (wird nur einmal angezeigt) und die URL notieren
   (`https://<deine-domain>/api/quick`).

### Kurzbefehl bauen (Kurzbefehle-App → „+“)

Name: **Chingón**. In den Details „Im Share-Sheet anzeigen“ aktivieren, Typ: Text.

| # | Aktion | Einstellung |
|---|--------|-------------|
| 1 | **Text** | Inhalt: dein Token. Umbenennen in `Token`. |
| 2 | **Wenn** *Kurzbefehleingabe* „hat keinen Wert“ | dann: **Nach Eingabe fragen** („Was willst du übersetzen?“), sonst: **Kurzbefehleingabe**. Nach „Ende Wenn“ ist das Ergebnis `Wenn-Ergebnis`. |
| 3 | **Inhalte von URL abrufen** | URL: `https://<deine-domain>/api/quick` · Methode: POST · Header: `Authorization` = `Bearer ` + *Token* · Anfragetext: JSON, Feld `text` (Text) = *Wenn-Ergebnis* |
| 4 | **Wörterbuchwert abrufen** | Schlüssel `display` aus *Inhalte von URL*. |
| 5 | **Hinweis anzeigen** (Show Alert) | Text: *Wörterbuchwert* (aus 4). „Abbrechen-Taste anzeigen“ an. „Abbrechen“ beendet den Kurzbefehl, „OK“ speichert. „Aus Menü auswählen“ kürzt den Text auf iOS, deshalb ein Hinweis. |
| 6 | **Inhalte von URL abrufen** | gleiche URL, POST, gleicher Header · JSON-Felder: `save` (Wörterbuch) = *Inhalte von URL* aus Schritt 3, `text` (Text) = *Wenn-Ergebnis* |
| 7 | **Wörterbuchwert abrufen** `display` → **Mitteilung anzeigen** | zeigt „¡Órale! … gespeichert“. |

### Benutzen

- Text in einer beliebigen App markieren → Teilen → **Chingón**.
- „Hey Siri, Chingón“ → Wort sagen.
- Action-Button oder Rückseite doppelt tippen (Einstellungen → Bedienungshilfen → Tippen → Auf Rückseite tippen) → Chingón.

## API

`POST /api/quick` mit `Authorization: Bearer <token>`

- `{ "text": "Bus" }` → `{ term, translations{de,en,es}, context_sentence, difficulty_rating, tags, synonyms, note, source_language, exists, display }`
- `{ "save": <Antwort von oben>, "text": "Bus" }` → `{ status: "added" | "exists", display }`

Fehler kommen als `{ error, display }` mit 400 / 401 / 429 / 5xx. Limit: 200 Übersetzungen pro Token und Tag.
Tokens lassen sich im Profil jederzeit widerrufen. In der DB liegt nur ihr SHA-256-Hash (Migration 029).
