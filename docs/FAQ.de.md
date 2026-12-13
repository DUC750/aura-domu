# Aura domu – Häufige Fragen

## Im Browser klappt es, in der Home-Assistant-App kommt ein Fehler oder eine alte Version

Die App speichert eine eigene Kopie der Dashboard-Dateien. Nach einem Update zeigt sie deshalb manchmal noch die alte Version oder einen Konfigurationsfehler, obwohl im Browser alles stimmt.

So leerst du diese Kopie:

- **Android:** Seitenleiste → Einstellungen → Companion App → Fehlerbehebung → **Frontend-Cache zurücksetzen** (englisch: *Reset frontend cache*)
- **iPhone/iPad:** Seitenleiste → App-Konfiguration → Debugging → **Frontend-Cache zurücksetzen** (englisch: *Reset frontend cache*)

Danach die App ganz schließen und neu öffnen.

Hast du Aura domu von Hand installiert, ändere nach jedem Update auch die Zahl hinter `?v=` in der Ressource (Einstellungen → Dashboards → ⋮ → Ressourcen), z. B. `/local/aura-domu.js?v=0.19.46`.

## „Custom element doesn't exist: aura-domu“

Der Browser hat noch eine alte Kopie. Seite hart neu laden (Strg+Umschalt+R). Bei manueller Installation `?v=` in der Ressource erhöhen.

## Wo werden meine Einstellungen gespeichert, und wie sichere ich sie?

Ausgeblendete, umbenannte und von Hand zugeordnete Geräte speichert Aura in deinem Home-Assistant-Konto. Die normale Home-Assistant-Sicherung (Einstellungen → System → Backups) enthält sie also schon. Zusätzlich kannst du sie unter **Einstellungen → Einstellungen für Aura domu** als Text kopieren oder als Datei speichern und auf einem anderen Konto, z. B. dem Wandtablet, wieder laden.
