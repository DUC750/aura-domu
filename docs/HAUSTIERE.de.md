# Haustiere im Reiter Personen

Aura zeigt Haustiere unter den Personen, im eigenen Abschnitt **Haustiere**. Ohne Tier-Tracker ändert sich nichts.

## Was angezeigt wird

- Name und Bild des Tieres (Bild aus HA oder per YAML `picture`)
- wo das Tier ist und seit wann, z. B. *Abwesend seit 14:20*; mit Katzenklappe *Draußen seit 14:20* oder *Zuhause seit 07:05*
- Akku des Trackers, gut sichtbar mit Balken; ab 20 % rot mit dem Hinweis *Bald laden oder Batterie wechseln*
- *Auf der Karte zeigen*: öffnet den Tracker in Home Assistant mit der Karte

## Woher die Tiere kommen

1. **Automatisch:** GPS-Halsband-Tracker (Tractive, Weenect) und Katzenklappen (Sure Petcare), sobald ihre Integration in Home Assistant eingerichtet ist.
2. **Selbst wählen:** Einstellungen → Zuhause → Personen → *Haustiere* → *Haustiere wählen*. Hier geht jeder Tracker (`device_tracker.*`), eine eigene Person für das Tier (`person.*`) oder ein Anwesenheitssensor. Eine Person, die als Tier gewählt ist, zählt nicht mehr als Mitbewohner.
3. **Ausblenden:** dort auf *Ausgeblendet* tippen, oder in YAML `pets: false`.

## YAML (optional)

```yaml
pets:
  - entity: device_tracker.minka_tracker
    name: Minka                # Standard: Name aus HA ohne „Tracker“
    picture: /local/minka.jpg
    battery: false             # Akku-Zeile ausblenden, oder eigener Akku-Sensor
  - binary_sensor.felix        # Kurzform, z. B. Katzenklappe
```

Die Auswahl in den Einstellungen hat Vorrang vor YAML.
