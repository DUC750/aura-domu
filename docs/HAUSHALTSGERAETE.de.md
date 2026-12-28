# Haushaltsgeräte (Deutsch)

Aura zeigt Spülmaschine, Waschmaschine, Trockner, Kaffeevollautomat und Backofen als Gerätekarte im jeweiligen Raum an. Die Karte enthält den Betriebszustand, das Programmende bzw. die Restzeit, den Fortschritt und beim Backofen die Temperatur. Läuft ein Programm, ist die Karte hervorgehoben. Ist es fertig, erscheint ein Ereignis wie „Spülgang beendet“ oder „Kaffee ist fertig“.

## Details und Wartung

Tippe auf **Details**, um Messwerte, Programm und verfügbare Bedienelemente zu sehen. Für Start und Stopp musst du ein zweites Mal tippen. Mit `popups: false` öffnet sich direkt der Home-Assistant-Dialog.

Unter **Wartung** zeigt Aura dem Gerät zugeordnete Binärsensoren der Geräteklasse `problem` an. Bei manueller Konfiguration kannst du am Gerät beispielsweise `problems: [binary_sensor.kaffee_entkalken, binary_sensor.kaffee_filter]` eintragen. Verwende Sensoren, bei denen `on` eine Warnung bedeutet. Ohne zugeordnete Sensoren entfällt der Abschnitt.

## Automatische Erkennung

Voraussetzung: Das Gerät ist in Home Assistant einem **Bereich** zugeordnet (Einstellungen → Geräte → Gerät → Bereich).

- **Gerätetyp** aus dem Gerätenamen (Deutsch, Englisch, Polnisch: Geschirrspüler, Spülmaschine, Waschmaschine, Trockner, Kaffee, Backofen …). Bei Home Connect (Bosch, Siemens) zusätzlich aus dem Modellcode, z. B. `SN…` Spülmaschine, `WT…` Trockner, `TI…` Kaffeevollautomat, `HB…` Backofen.
- **Status** aus dem Übersetzungsschlüssel der Entität (`operation_state`) oder einem Sensor mit typischen Programmzuständen (`run`, `finished` …). Deutsche Entitäts-IDs wie `sensor.geschirrspuler_betriebszustand` funktionieren also.
- **Programmende/Restzeit/Fortschritt** ebenfalls über den Übersetzungsschlüssel (`program_finish_time`, `program_progress`) oder deutsche Namen.
- Den Statustext übersetzt Home Assistant selbst („Läuft“, „Bereit“ …).

## Was die Karte zeigt (je nachdem, was das Gerät liefert)

- **Status** groß, während eines Programms hervorgehoben
- **Start**, **Dauer**, **Endet**, **Verbleibend**, **Fortschritt**: nur während ein Programm läuft. Im Standby sind diese Werte bei Home Connect „nicht verfügbar“ und werden ausgeblendet
- **Tür** offen/geschlossen
- **Programm wählen** und **Start**: Bei Home Connect startet Aura das gewählte Programm. Das funktioniert nur, wenn an der Maschine **Fernstart** aktiviert ist, sonst zeigt die Karte einen Hinweis. Bei anderen Herstellern nutzt Aura deren Start-Taste, falls vorhanden
- **Stopp** (und Pause/Fortsetzen, falls vorhanden), solange ein Programm läuft

Die Erkennung ist herstellerunabhängig: Home Connect (Bosch, Siemens, Neff, Gaggenau), Miele, SmartThings (Samsung), LG ThinQ und ähnliche Integrationen werden über Übersetzungsschlüssel, Zustände und Namen (Deutsch, Englisch, Polnisch) erkannt. Fehlende Werte blendet die Karte einfach aus.

**Teststand:** Auf echter Hardware getestet mit einer Siemens-Spülmaschine (Home Connect). Waschmaschine, Trockner, Kaffeevollautomat, Backofen sowie Miele, SmartThings (Samsung) und LG ThinQ sind mit realistischen Entitäts-Sets in automatischen Tests abgedeckt, aber noch nicht an echten Geräten ausprobiert. Rückmeldungen sind willkommen.

## Manuell (YAML), falls etwas nicht erkannt wird

```yaml
rooms:
  - id: kuche
    name: Küche
    devices:
      - type: dishwasher          # washer, dryer, dishwasher, coffee, oven
        name: Spülmaschine
        status: sensor.geschirrspuler_betriebszustand
        end_time: sensor.geschirrspuler_programmende
        progress: sensor.geschirrspuler_programmfortschritt
```

Hinweis: Mit einer eigenen `rooms:`-Liste baut Aura die Räume nicht mehr automatisch. Am einfachsten kopierst du vorher unter Aura → Einstellungen → „Fertige Konfiguration“ den aktuellen Stand und ergänzt ihn.
