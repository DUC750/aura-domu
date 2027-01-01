# Instalacja: szczegóły

[← Wróć do README](../../README.pl.md)

Krótkie kroki są w [README](../../README.pl.md#instalacja). Tu jest reszta: instalacja ręczna, języki i aktualizacje.

## Marketplace i HACS

Marketplace i HACS same dodają zasób pulpitu i informują o nowych wersjach. Jeśli zasoby pulpitu masz w YAML, dopisz linię zasobu, którą pokaże okno instalacji. Aura była już zainstalowana przez HACS? Po aktualizacji Home Assistant do 2026.11 Marketplace przejmuje ją razem z zasobem, więc nie trzeba nic instalować od nowa. Jeśli Aura była wcześniej dodana jako repozytorium niestandardowe, ten wpis można usunąć, bo Aura domu jest na domyślnej liście. Więcej: [Marketplace w dokumentacji Home Assistant](https://www.home-assistant.io/integrations/marketplace/) (po angielsku).

Marketplace i HACS instalują ilustracje nagłówków obok modułu. Aura wczytuje je po wyświetleniu odpowiedniej zakładki. Czcionka Inter Tight też jest w wydaniu, więc Aura nie łączy się z Google Fonts.

## Instalacja ręczna

1. Pobierz `aura-domu.js` z [najnowszego wydania](https://github.com/krystianokris/aura-domu/releases/latest) i skopiuj do `/config/www/aura-domu.js`.
2. **Ustawienia → Pulpity → ⋮ → Zasoby → Dodaj zasób**: `/local/aura-domu.js?v=0.42.0`, typ **Moduł JavaScript**.
3. Aby wyświetlać wbudowane ilustracje nagłówków, pobierz wszystkie pliki `header-*.webp` z tego samego wydania do `/config/www/img/`. Sam moduł również działa i wyświetla grafikę zastępczą w miejscu każdej brakującej ilustracji.
4. Aby używać czcionki Inter Tight, pobierz wszystkie pliki `font-*` z tego samego wydania do `/config/www/fonts/`. Bez nich Aura używa czcionki systemowej urządzenia.
5. Przy każdej aktualizacji zmień `?v=` na nowy numer — przeglądarka trzyma pliki z `/local` nawet 31 dni.

Potem [dodaj pulpit](../../README.pl.md#instalacja).

## Języki

Otwórz **Ustawienia → Menu i wygląd → Język**, aby wybrać zainstalowany język. Tryb automatyczny korzysta z języka Home Assistanta. Wybór zapisuje się w ustawieniach konta Aury. Otwórz **Zarządzaj innymi językami**, aby zainstalować język do użytku bez sieci lub usunąć go z tej przeglądarki. Po usunięciu aktywnego języka Aura wybiera tryb automatyczny, jeśli jego język jest nadal zainstalowany. W przeciwnym razie używa angielskiego.

Marketplace i HACS instalują pliki języków z wydania obok `aura-domu.js`. Przy instalacji ręcznej sam plik JavaScript zawiera polski i angielski. Aby użyć innych języków, skopiuj katalog `dist/i18n/` i plik `dist/languages.json` z tego samego wydania obok modułu. Jeśli Aura nie może wczytać wybranego języka, użyje angielskiego i wyświetli informację w **Ustawienia → Menu i wygląd → Język**.

## Aktualizacje

**Ustawienia przetrwają aktualizację.** Ustawienia Aury (na koncie HA albo na tym ekranie) i YAML pulpitu zostają. Własne zmiany zapisuj w YAML albo w Ustawieniach.

Przy instalacji przez Marketplace (dawniej HACS) zaktualizuj tam Aurę i odśwież pulpit. Przy instalacji ręcznej podmień plik modułu i zmień adres zasobu na `/local/aura-domu.js?v=0.42.0`. Jeśli zainstalowano ilustracje nagłówków, skopiuj pliki z nowego wydania do `/config/www/img/`. Tak samo pliki `font-*` do `/config/www/fonts/`. Zachowaj dotychczasowy YAML i ustawienia przeglądarki.
