# Pełny ekran i tablet na ścianie

[← Wróć do README](../../README.pl.md)

Ukryj menu Home Assistanta i włącz wygaszacz.

Bez paska HA i menu bocznego — jak na zrzutach. Najprościej: **Ustawienia → Pełny ekran → Włączone** na tablecie (zapamiętuje to urządzenie) albo `kiosk: true` w konfiguracji karty (dla wszystkich ekranów). Nie potrzeba żadnego dodatku. Pasek i menu znikają tylko na pulpicie z Aurą; w trybie edycji pulpitu i z `?disable_km` w adresie są widoczne. Przycisk **Pokaż menu HA** w Ustawieniach przywraca menu.

Na tablecie na ścianie przydaje się też **wygaszacz ekranu** (Ustawienia → Menu i wygląd → Wygaszacz i animacje albo `screensaver: 300`). Do wyboru jest pięć stylów: **Kula i orbita**, **Stacja i pogoda**, **Horyzont**, **Minimalny** (czarny OLED) oraz **Czarny ekran**. Wygaszacz włącza się po wybranym czasie bez dotyku. Stuknięcie go zamyka i nie przełącza niczego pod spodem; dzwonek i alarm też go zamykają. Napis co minutę lekko się przesuwa, żeby zapobiegać wypalaniu ekranu.

**Kamery na ekranie Dom na tablecie ściennym.** Aura zatrzymuje obraz na żywo na ekranie Dom, gdy włączy się jej własny wygaszacz lub gdy przeglądarka zgłosi ukrycie strony. Jeśli Fully Kiosk Browser tylko przyciemni ekran, a strona pozostanie widoczna, strumienie nadal działają. Aby zatrzymać je po okresie bezczynności, ustaw opóźnienie wygaszacza Aury na tym tablecie. Możesz wybrać styl **Czarny ekran**. Aura nie ma osobnego limitu bezczynności dla samych kamer.

Możesz też dalej używać dodatku [kiosk-mode](https://github.com/NemesisRE/kiosk-mode) z Marketplace (dawniej HACS) — wtedy dodaj na górze YAML pulpitu:
```yaml
kiosk_mode:
  kiosk: true
```
Do ustawień HA wchodzisz wtedy z zakładki **Ustawienia** karty. Żeby edytować pulpit, dopisz do adresu `?disable_km&edit=1` albo użyj przycisku „Edytuj pulpit” w Ustawieniach.
