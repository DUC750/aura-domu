# Aura domu – Häufige Fragen

## Wie richte ich die Leistungsspitze ein?

Wähle unter **Einstellungen → Energiesensoren → Leistungsspitze** den bisherigen Leistungsmittelwert des laufenden Intervalls (`current`) oder den prognostizierten Mittelwert am Intervallende (`forecast`). Mindestens eine dieser Angaben aktiviert die Kachel im Energie-Tab. Die Prognose hat Vorrang. Fällt sie aus, zeigt Aura den aktuellen Mittelwert mit passender Beschriftung. Optional sind der Mittelwert des letzten Intervalls (`last`) und der bisher höchste Intervallmittelwert des Monats (`month_max`). Home Assistant muss diese Werte bereitstellen. Momentanleistung und Energiezählerstände eignen sich dafür nicht.

Verwende Entitäten vom Typ `sensor`, `number` oder `input_number` mit W, kW oder MW. Gib eine positive Leistungsgrenze in kW ein oder wähle eine Grenzwertentität. Diese hat Vorrang vor dem festen Wert. Die Warnschwelle liegt bei 5–100 % (Standard 80 %). Rot bedeutet, dass der angezeigte Wert die Grenze überschreitet. Fehlende, ungültige oder einheitenlose Messwerte erscheinen als **—**. Negative Werte behalten ihr Vorzeichen und erhalten keinen Balken. Aura berechnet keine Tarife und schaltet keine Geräte.

Die Intervalllänge beträgt 1–1440 ganze Minuten (Standard 15). Die Zählung beginnt täglich um Mitternacht in der HA-Zeitzone, ohne Zeitzonenangabe in UTC. Bei versetzten Intervallen, durchlaufenden Zyklen über Mitternacht oder Zeitumstellungen empfiehlt sich unter **Intervallende** ein Zeitstempelsensor mit dem nächsten Ende in ISO 8601 samt UTC-Versatz oder Z. Ist das Ende abgelaufen, unbekannt oder weiter als ein Intervall entfernt, erscheint **—**. Die aktive Karte aktualisiert die aufgerundete Minutenzahl mit dem vorhandenen Zehnsekundentakt.

YAML ist optional. Lass ungenutzte Felder weg. Ein numerisches `limit` wie `10` steht für kW, `warn_at` ist ein Anteil. Gespeicherte Einstellungen überschreiben jeweils das entsprechende YAML-Feld. Leere es in den Einstellungen, um den Standard wiederherzustellen. `peak: false` deaktiviert die Kachel unabhängig von den Einstellungen.

```yaml
energy_page:
  peak:
    current: sensor.interval_average
    forecast: sensor.interval_forecast
    last: sensor.previous_average
    month_max: sensor.monthly_peak
    limit: input_number.power_limit
    warn_at: 0.8
    interval: 15
    interval_end: sensor.interval_end
```

## Im Browser klappt es, in der Home-Assistant-App kommt ein Fehler oder eine alte Version

Die App speichert eine eigene Kopie der Dashboard-Dateien. Nach einem Update zeigt sie deshalb manchmal noch die alte Version oder einen Konfigurationsfehler, obwohl im Browser alles stimmt.

So leerst du diese Kopie:

- **Android:** Seitenleiste → Einstellungen → Companion App → Fehlerbehebung → **Frontend-Cache zurücksetzen** (englisch: *Reset frontend cache*)
- **iPhone/iPad:** Seitenleiste → App-Konfiguration → Debugging → **Frontend-Cache zurücksetzen** (englisch: *Reset frontend cache*)

Danach die App ganz schließen und neu öffnen.

Hast du Aura domu von Hand installiert, ändere nach jedem Update auch die Zahl hinter `?v=` in der Ressource (Einstellungen → Dashboards → ⋮ → Ressourcen), z. B. `/local/aura-domu.js?v=0.19.55`.

## „Custom element doesn't exist: aura-domu“

Der Browser hat noch eine alte Kopie. Seite hart neu laden (Strg+Umschalt+R). Bei manueller Installation `?v=` in der Ressource erhöhen.

## Wo werden meine Einstellungen gespeichert, und wie sichere ich sie?

Ausgeblendete, umbenannte und von Hand zugeordnete Geräte speichert Aura in deinem Home-Assistant-Konto. Die normale Home-Assistant-Sicherung (Einstellungen → System → Backups) enthält sie also schon. Zusätzlich kannst du sie unter **Einstellungen → Einstellungen für Aura domu** als Text kopieren oder als Datei speichern und auf einem anderen Konto, z. B. dem Wandtablet, wieder laden.
