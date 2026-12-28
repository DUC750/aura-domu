<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.png">
    <img src="docs/logo-light.png" alt="Aura domu logo" width="120" height="120">
  </picture>
</p>

<h1 align="center">Aura domu</h1>

<h3 align="center">Twój inteligentny dom. Pięknie połączony.</h3>

<p align="center">Gotowy do użycia, pełnoekranowy pulpit dla Home Assistanta.<br>Sama znajduje pokoje i urządzenia. Resztę zmienisz kilkoma stuknięciami.</p>

<p align="center">
  <a href="https://krystianokris.github.io/aura-domu/demo/"><img src="https://img.shields.io/badge/Zobacz_demo-176B87?style=for-the-badge" alt="Zobacz demo"></a>
  <a href="#instalacja"><img src="https://img.shields.io/badge/Zacznij_tutaj-41BDF5?style=for-the-badge" alt="Rozpocznij instalację"></a>
</p>

<p align="center">
  <a href="https://github.com/krystianokris/aura-domu/releases"><img alt="Wydanie" src="https://img.shields.io/github/v/release/krystianokris/aura-domu?style=flat-square"></a>
  <a href="https://www.home-assistant.io/integrations/marketplace/"><img alt="Marketplace (dawniej HACS)" src="https://img.shields.io/badge/Marketplace%20(formerly%20HACS)-Default-41BDF5?style=flat-square"></a>
  <img alt="Licencja" src="https://img.shields.io/github/license/krystianokris/aura-domu?style=flat-square">
  <a href="https://buymeacoffee.com/krystianokris"><img alt="Postaw mi kawę" src="https://img.shields.io/badge/Postaw%20mi%20kaw%C4%99-wsparcie-FFDD00?style=flat-square&logo=buymeacoffee&logoColor=black"></a>
</p>

<p align="center"><a href="README.md">English</a> · <b>Polski</b> · <a href="https://krystianokris.github.io/aura-domu/demo/">Demo w przeglądarce</a></p>

<p align="center">
  <a href="https://krystianokris.github.io/aura-domu/demo/"><img src="docs/screenshots/pl/home.webp" alt="Ekran główny Aury domu z pokojami, pogodą i energią" width="100%"></a>
</p>

<p align="center"><em>Wypróbuj interaktywne demo — bez instalacji i bez połączenia z Home Assistantem.</em></p>

## Instalacja

**Potrzebujesz:** Home Assistanta i konta administratora. Zajmie to około 5 minut.

### 1. Zainstaluj Aurę

- **Home Assistant 2026.11 lub nowszy:** otwórz **Ustawienia → Marketplace**, wyszukaj **Aura domu**, otwórz ją i stuknij **Zainstaluj**.
- **Starszy Home Assistant:** otwórz **HACS**, wyszukaj **Aura domu**, otwórz ją i stuknij **Pobierz**.

Marketplace to nowa nazwa HACS. Masz starszego Home Assistanta bez HACS? Zobacz [instalację ręczną](https://krystianokris.github.io/aura-domu/help/?lang=pl&p=installation#instalacja-ręczna).

### 2. Odśwież przeglądarkę

Naciśnij **Ctrl + Shift + R** (na Macu: **Cmd + Shift + R**).

### 3. Dodaj pulpit

Aura potrzebuje własnego pulpitu. Robisz to tylko raz.

1. Otwórz **Ustawienia → Pulpity → Dodaj pulpit → Nowy pulpit od zera**. Wpisz nazwę, na przykład *Aura*, i utwórz pulpit.
2. Otwórz nowy pulpit z menu po lewej i stuknij **Edytuj pulpit** (ołówek w prawym górnym rogu).
3. Stuknij **⋮** w prawym górnym rogu, a potem **Edytor kodu (YAML)**.
4. Usuń wszystko, co tam jest, wklej to i stuknij **Zapisz**:

```yaml
views:
  - title: Dom
    path: dom
    type: panel
    cards:
      - type: custom:aura-domu
```

5. Zamknij edytor i zakończ edycję pulpitu. Aura jest na ekranie.

To jedyny kod, który trzeba wkleić.

### 4. Przypisz urządzenia do pokoi

Aura bierze pokoje z **obszarów** Home Assistanta. Jeśli brakuje pokoju albo urządzenia, otwórz w Home Assistancie **Ustawienia → Obszary** i dodaj urządzenie do jego pokoju.

To wszystko. Wygląd, zakładki i urządzenia zmienisz w Aurze po stuknięciu trybika.

## Coś nie działa?

| Problem | Co zrobić |
|---|---|
| **„Custom element doesn't exist: aura-domu”** | Przeglądarka ma starą kopię. Naciśnij **Ctrl + Shift + R**. |
| **Działa w przeglądarce, ale nie w aplikacji na telefonie** | Wyczyść kopię w aplikacji. **Android:** Ustawienia → Aplikacja towarzysząca → Rozwiązywanie problemów → **Reset frontend cache**. **iPhone/iPad:** Konfiguracja aplikacji → Debugowanie → **Reset frontend cache**. Potem zamknij aplikację całkowicie i otwórz ponownie. |
| **Brakuje pokoju albo urządzenia** | Dodaj urządzenie do obszaru w Home Assistancie: **Ustawienia → Obszary**. |
| **Urządzenie jest w złym miejscu** | W Aurze otwórz **Ustawienia → Urządzenia w Aura** i zmień nazwę, rodzaj albo pokój, albo ukryj urządzenie. |
| **Brakuje zakładki** | Zakładki bez danych same się chowają. Sprawdź też w Aurze **Ustawienia → Zakładki w menu**. |

Dalej nie działa? [Zapytaj albo zgłoś problem](../../issues/new/choose). Podaj wersję Aury i Home Assistanta. Nigdy nie wklejaj haseł ani tokenów.

## Co dostajesz

| Ciemny motyw | Telefon |
|:---:|:---:|
| <img src="docs/screenshots/pl/home-dark.webp" alt="Pulpit w ciemnym motywie" width="100%"> | <img src="docs/screenshots/pl/mobile.webp" alt="Pulpit na telefonie" width="230"> |

- **Dom:** zegar, pogoda, ważne komunikaty, światła, ogrzewanie, energia i pokoje na jednym ekranie.
- **Pokoje:** światła, klimat, multimedia, rolety, czujniki i sprzęty w każdym pokoju.
- **Klimat i ogrzewanie:** termostaty, klimatyzatory, piec, pompa ciepła i grzejniki.
- **Energia:** moc na żywo, panele, magazyn, sieć, samochód i koszty.
- **Ochrona:** alarm, kamery, drzwi, okna, wycieki i zamki. Otwarcie bramy, drzwi lub zamka wymaga drugiego stuknięcia.
- **Na co dzień:** kalendarz, zadania, zakupy, kosze, domownicy, zwierzęta, multimedia, Formuła 1 i piłka nożna.
- **Własne zakładki:** do pięciu, z własnymi kafelkami, ikonami i obrazkami.
- **Każdy ekran:** telefon, komputer i tablet na ścianie, jasny i ciemny motyw, pełny ekran i wygaszacz.
- **19 języków.** Aura korzysta z języka profilu w Home Assistancie.

| Pokoje | Energia | Pogoda |
|---|---|---|
| ![Zakładka Pokoje](docs/screenshots/pl/rooms.webp) | ![Zakładka Energia](docs/screenshots/pl/energy.webp) | ![Zakładka Pogoda](docs/screenshots/pl/weather.webp) |

Aura steruje tylko tym, co stukniesz. Nigdy nie zmienia konfiguracji Twojego pulpitu. To **wersja beta**, więc nowe funkcje pojawiają się często.

## Więcej pomocy

| Strona | Co na niej jest |
|---|---|
| Poradniki z ilustracjami ([angielski](docs/GUIDES.md) · [niemiecki](docs/GUIDES.de.md)) | Edycja strony i podgląd kamery na pełnym ekranie |
| [Zrzuty ekranu](https://krystianokris.github.io/aura-domu/help/?lang=pl&p=gallery) | Wszystkie zakładki na obrazkach |
| [Co jest w zakładkach](https://krystianokris.github.io/aura-domu/help/?lang=pl&p=features) | Każda zakładka dokładnie |
| [Zmiany bez YAML](https://krystianokris.github.io/aura-domu/help/?lang=pl&p=customise) | Przesuwanie, nazwy i ukrywanie urządzeń, własne zakładki, wirtualne urządzenia |
| [Pełny ekran i tablet na ścianie](https://krystianokris.github.io/aura-domu/help/?lang=pl&p=full-screen) | Ukrycie menu Home Assistanta, wygaszacz |
| [Instalacja: szczegóły](https://krystianokris.github.io/aura-domu/help/?lang=pl&p=installation) | Instalacja ręczna, języki, aktualizacje |
| [YAML i wszystkie opcje](https://krystianokris.github.io/aura-domu/help/?lang=pl&p=configuration) | Dla zaawansowanych |

Jeśli lubisz Aurę, [daj projektowi gwiazdkę](https://github.com/krystianokris/aura-domu). Dzięki temu łatwiej ją znaleźć.

## 💛 Podziękowania
Dziękuję osobom, które pomagają ulepszać Aurę domu:

- **Sebastian Plesch** ([@phx2k5](https://github.com/phx2k5)): współtwórca Aury domu. Tworzy nowe funkcje i poprawki w pull requestach na GitHubie, uzupełnia tłumaczenia i zamienia pomysły oraz uwagi użytkowników w konkretne ulepszenia.
- **[@deku-m](https://github.com/deku-m)**: za znajdowanie błędów, proponowanie ulepszeń oraz dostarczanie poprawek i nowych funkcji w pull requestach na GitHubie.
- **Michael Dias**: za testowanie Aury, znajdowanie błędów, szczegółowe uwagi i świetne pomysły.
- **Leszek Koźmiński**: za sugestie, podpowiedzi i pomysły, dzięki którym Aura jest lepsza.

## Wsparcie projektu

<p align="center"><a href="https://buymeacoffee.com/krystianokris"><img alt="Postaw mi kawę" src="https://img.shields.io/badge/Postaw%20mi%20kaw%C4%99-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" height="40"></a><br><sub>Aura domu jest darmowa, a wszystkie funkcje są dostępne dla każdego. Jeśli Ci się podoba, możesz postawić mi kawę. To całkowicie dobrowolne. Pomysły, zgłoszenia błędów i tłumaczenia pomagają tak samo. Dziękuję!</sub></p>

## Licencja
[MIT](LICENSE)
