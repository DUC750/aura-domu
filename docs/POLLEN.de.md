# Pollenflug im Reiter Wetter

Aura zeigt im Reiter **Wetter** unter der Luftqualität einen Block **Pollenflug**: die Belastung heute
(keine bis sehr hoch), die Pollenarten, die gerade fliegen, und, wenn der Dienst das liefert, die Belastung morgen.
Ohne Pollendaten bleibt der Reiter wie bisher.

## Woher die Daten kommen

1. **Pollen-Integration in Home Assistant** (wird automatisch erkannt, nichts einzustellen):
   DWD Pollenflug, Google Pollen (pollenlevels), AccuWeather (Pollen-Sensoren in HA erst aktivieren),
   Tomorrow.io, Polleninformation.at und andere Sensoren mit „Pollen“ im Namen.
2. **Open-Meteo direkt aus Aura**, wenn keine Integration da ist:
   Einstellungen → Zuhause → Wetter → **Pollenflug aus dem Internet** → Ein.
   Kostenlos, ohne Konto. Erle, Birke, Olive, Gräser, Beifuß und Ambrosia für heute und morgen (Daten: CAMS).
   Nur Europa und nur in der Pollensaison. Außerhalb der Saison steht dort „Keine Pollendaten“.

Datenschutz: Mit Open-Meteo schickt der Browser die auf etwa 1 km gerundete Position deines Zuhauses
(aus Home Assistant) an Open-Meteo, höchstens einmal pro Stunde. Deshalb ist der Schalter standardmäßig aus.

## YAML (optional)

```yaml
pollen:
  web: true                 # Open-Meteo als Voreinstellung (der Schalter in den Einstellungen gewinnt)
  entities:                 # eigene Sensoren statt automatischer Erkennung
    - entity: sensor.pollenflug_birke_124
      name: Birke
```

`pollen: false` blendet den Block ganz aus.
