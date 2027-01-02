# Co jest w zakładkach

[← Wróć do README](../../README.pl.md)

Wszystkie zakładki dokładnie. Zakładki bez danych same się chowają.

## Dom

Zegar, powitanie i **kula nastroju domu**: kolor zależy od temperatury w pokojach, tempo pulsowania od poboru prądu, czerwień oznacza alarm. Pod spodem sceny, kafelki *Teraz* (światła z „Zgaś wszystkie”, termostat, energia z wykresem, ochrona) i pokoje. Zdarzenia — dzwonek, wyciek, czad, koniec prania — pojawiają się na kuli. Gdy jutro jest odbiór śmieci albo trwa weekend F1, pokazuje się przypomnienie. Pasek **Komunikaty** nad *Teraz* pokazuje tylko to, co wymaga uwagi: komunikaty Home Assistanta (× usuwa je w HA), okna i drzwi otwarte dłużej niż 5 minut, koniec programu AGD i własne czujniki albo pomocników (np. „poczta w skrzynce”). Znika, gdy nic nie ma; każde źródło wyłączysz w **Ustawienia → Komunikaty na Domu**. Jeśli Dom ma pokazywać tylko karty, wybierz **Nie pokazuj** w **Ustawienia → Dom → Dom i domownicy → Pokoje na Domu**; zakładka Pokoje nadal pokazuje wszystkie.

## Pokoje

Włącz **Ustawienia → Pokoje i piętra → Pokaż obecność w pokojach**, aby na kafelkach pokoi na Domu i w Pokojach pojawiała się ikona osoby, gdy czujnik obecności lub zajętości w tym pokoju wykryje obecność (opcjonalnie można uwzględnić też czujniki ruchu). Opcja jest domyślnie wyłączona.
Kafelki pokoi z temperaturą i liczbą świateł (żarówka zapala lub gasi cały pokój). W pokoju sekcje **Światła** (z suwakiem jasności), **Klimat**, **Multimedia**, **Czujniki** i **Urządzenia** — pralka, suszarka, drukarka 3D, kuweta, karmnik, oczyszczacz… Na dole pasek do przełączania pokoi. Pokoje są pogrupowane według **pięter** (Parter, Piętro…) z liczbą świateł i zakresem temperatur, a zakładka Pokoje pokazuje wszystkie **rolety** z przyciskami Otwórz / Zamknij wszystkie. W pokoju jest też sekcja **Rolety i bramy** z ▲ ■ ▼.

**Szczegóły AGD.** W pokoju wybierz **Szczegóły** na kafelku pralki, suszarki, zmywarki, ekspresu lub piekarnika. Okno pokazuje dostępne odczyty i przyciski. Start i zatrzymanie wymagają drugiego stuknięcia. **Konserwacja** pokazuje czujniki problemów urządzenia lub encje ostrzeżeń podane w polu `problems` w konfiguracji ręcznej. Przy `popups: false` przycisk otwiera okno Home Assistant.

**Co widać na kafelku AGD.** W oknie **Szczegóły** stuknij **Dostosuj kafelek**. Każdy odczyt, program i przyciski włączysz albo ukryjesz osobno, a przez **Dodaj chip** dodasz inny czujnik, np. moc. Pełna lista zawsze zostaje w **Szczegóły**. To samo okno jest w **Ustawienia → Urządzenia w Aura** pod czujnikiem stanu urządzenia.

**Ciepła woda.** Zbiornik z Home Assistanta (`water_heater`) pojawia się w swoim pokoju, w sekcji **Urządzenia**: temperatura, cel z przyciskami − i + oraz tryby pracy, które podaje urządzenie. Możesz go też dodać na dowolnej zakładce przez **Dodaj kafelek**.

**Podlewanie ogrodu.** Jeden kafelek w pokoju pokazuje, co podlewa i od kiedy, czujnik deszczu i następne podlewanie. Każda sekcja to wiersz z ptaszkiem i własnymi minutami. Zaznacz sekcje i stuknij **Start**: podlewają po kolei, od góry. Przełącza je Home Assistant małym skryptem zapisanym przez Aurę, więc działa to także po zamknięciu Aury. Pierwszy raz kilka sekcji musi uruchomić administrator. Po ponownym uruchomieniu Home Assistanta czekające sekcje już nie ruszą. Sekcja uruchomiona w Aurze odlicza na tym urządzeniu, ile zostało. Programy mają własne przyciski, a **Zatrzymaj podlewanie** zamyka każdą działającą sekcję. Aura sama znajduje Rain Bird, Hydrawise, Rachio, RainMachine, OpenSprinkler, B-hyve, Gardena i Irrigation Unlimited. W **Ustawienia → Urządzenia → Podlewanie ogrodu** dodasz dowolne inne zawory i przełączniki oraz wybierzesz sekcje, programy, czujnik deszczu, pokój, nazwy i kolejność. Czas odlicza sterownik, więc woda zatrzyma się także przy zamkniętej Aurze. Zwykły zawór albo przełącznik nie ma takiego zegara: jego przycisk to **Włącz** i woda leci, dopóki jej nie zatrzymasz. Jeśli chcesz tam czas, zrób w Home Assistant skrypt, który zamyka zawór, i dodaj go jako program. Hydrawise nie ma polecenia zatrzymania wszystkiego, więc jego własny plan może przejść do następnej sekcji.

| Pokoje | Pokój | Pokój na telefonie |
|---|---|---|
| ![](../screenshots/pl/rooms.webp) | ![](../screenshots/pl/room.webp) | ![](../screenshots/pl/mobile-room.webp) |

## Klimat i Ogrzewanie

Gdy dom ma jedno i drugie, są w **jednej zakładce Klimat**: pokoje z termostatami, klimatyzacja, wentylatory, rekuperator, a niżej kocioł, tryb i plan ogrzewania. Nagłówek pokazuje średnią temperaturę oraz pokoje, które grzeją lub chłodzą. Na telefonie pokój to jeden wiersz z − i +, a stuknięcie w nazwę otwiera pełną kartę. Wolisz dwie zakładki? **Ustawienia → Ogrzewanie → Gdzie pokazać ogrzewanie → Osobna zakładka**. Jeśli jedna z zakładek jest ukryta, nic się nie zmienia.

**Rekuperator**, który jest urządzeniem w Home Assistant, Aura znajduje sama. Inny, np. złożony z encji Modbus albo szablonów, dodasz w **Ustawienia → Ogrzewanie → Rekuperatory**: wybierz jego wentylator i stuknij **Dobierz czujniki po nazwie**.

**Plan ogrzewania → Presety zamiast temperatur** (domyślnie wyłączone): termostaty z obydwoma presetami `comfort` i `eco`, np. Versatile Thermostat, dostają Komfort w godzinach „Ciepło” i Eco poza nimi, a temperatury zostają w termostacie. Termostaty bez tych presetów nadal dostają temperatury „Ciepło” i „Oszczędnie”. Opcja pojawia się, gdy choć jeden termostat ma oba presety.

Temperatura i wilgotność każdego pokoju i wszystkie termostaty. **Klimatyzacje** mają własny panel zbudowany z tego, co urządzenie podaje w HA: tryby (Grzej, Chłodź, Osusz, Wentylator, Auto…), nawiew, kierunek góra–dół i lewo–prawo, presety (Eco, Turbo, Sen…) i włącznik. **Ogrzewanie** pokazuje kocioł (płomień i przepływ w rurach, gdy grzeje), obiegi pokoi z zaworami i podłogówką, tryby **Auto / Komfort / Eco / Boost** (zmiana od razu po stuknięciu), gaz dziś i czas pracy kotła z historii. W **mieszkaniu bez własnego kotła** (same głowice grzejników) zakładka pokazuje tylko pokoje: przegląd ze średnią temperaturą, pokojami, które proszą o ciepło, i najchłodniejszym pokojem, otwarcie zaworu w każdym pokoju i te same tryby dla wszystkich pokoi.

| Klimat | Ogrzewanie |
|---|---|
| ![](../screenshots/pl/climate.webp) | ![](../screenshots/pl/heating.webp) |

| Ogrzewanie w mieszkaniu (same głowice, bez kotła) |
|---|
| ![](../screenshots/pl/heating-flat.webp) |

Opcjonalny kafelek **pompy ciepła** pokazuje jednostkę zewnętrzną, stan pracy oraz dostępne odczyty, np. moc, modulację, temperaturę zasilania i powrotu, ciepłą wodę, zużycie energii, uzysk ciepła, COP, odszranianie i usterki. Włącz go w **Ustawienia → Pompa ciepła** i wskaż odpowiednie czujniki. Gdy masz też kocioł, oba źródła mogą stać obok siebie, każde ze swoim stanem, temperaturą i zużyciem dziś. Gdy jedynym termostatem w domu jest sama pompa ciepła, zakładka Ogrzewanie pokazuje ją od razu: co teraz robi, ogrzewanie i ciepłą wodę, bez grzejników i pokoi. Odczyty Panasonic Aquarea (Panasonic Comfort Cloud) Aura znajduje sama.

## Rolety

Osobna zakładka (pojawia się, gdy dom ma rolety): każda roleta jako rysowane okno z roletą opuszczoną do prawdziwej pozycji, suwak pozycji i ▲ ■ ▼ (żaluzje mają też suwak lameli albo Otwórz i Zamknij, gdy urządzenie nie przyjmuje pozycji lameli; narysowane lamele obracają się razem z nimi), pogrupowane po pokojach i piętrach, do tego **Otwórz wszystkie / 50% / Zamknij wszystkie**. Stuknij rysunek albo nazwę, żeby otworzyć okienko. Bramy i drzwi garażowe zostają na Ochronie, więc „Zamknij wszystkie” nigdy ich nie rusza. Na ekranie Dom pojawia się kafelek **Rolety** obok Świateł, Klimatu, Energii i Ochrony.

**Bramy nigdy nie są sterowane razem z roletami, a otwarcie bramy wymaga dwóch stuknięć.** Karta sprawdza klasę w Home Assistancie, listę `locks`, `type` i nazwę. Urządzenie, którego nie jest pewna, chroni tak samo jak bramę. Jeśli brakuje tu rolety, otwórz jej ustawienia w Home Assistancie i w „Pokaż jako” wybierz typ rolety. Przy własnej liście `rooms` możesz zamiast tego użyć `type: shade`. Nigdy nie rób tego dla bramy, garażu ani drzwi. Oknami, markizami i przepustnicami sterujesz w ich pokoju, a nie razem z roletami. Rozpoznawanie po nazwie nie daje pełnej pewności, więc ustaw każdej bramie właściwą klasę albo dodaj ją do `locks`.

## Pogoda

Rysowana, animowana scena: słońce, księżyc z gwiazdami, chmury, deszcz, śnieg, grad, mgła, wiatr i burza; wieczorem w oknie domu pali się światło, w zimne dni z komina leci dym. Do tego wiatr z kompasem, wilgotność, ciśnienie, wschód i zachód słońca, prognoza godzinowa z wykresem i prognoza na kolejne dni.

| Jasny | Ciemny |
|---|---|
| ![](../screenshots/pl/weather.webp) | ![](../screenshots/pl/weather-dark.webp) |

**Pogoda pokazuje „pochmurno”, a pada.** Integracje pogody (np. met.no) to prognoza, nie pomiar. Karta bierze opady z prognozy na bieżącą godzinę, ale czujnik deszczu dałby dokładny stan.

## Zadania

Karta **Zadania** na ekranie Dom dla list zadań z Home Assistanta (Lokalna lista zadań, Google Tasks, Todoist, CalDAV…). Pokazuje tylko wybrane listy: otwórz **Ustawienia → Karty na Domu** i stuknij **Wybierz listy** przy *Zadaniach* (albo **Ustawienia → Dom i domownicy → Listy zadań**). Bez wybranej listy karta się nie pokazuje. Karta liczy otwarte zadania i podaje, ile jest po terminie i na dziś. Stuknięcie otwiera listę: dopisywanie, odhaczanie i czyszczenie zrobionych. Zadania z terminem są na górze, posortowane po dacie, z dopiskiem *Dziś*, *Jutro* albo datą, a te po terminie na czerwono. Listy zakupów mają nadal własną kartę **Zakupy**.

## Kalendarz

**Nadchodzące dni pod miesiącem** w ustawieniach kalendarza dodają pod widokiem miesiąca listę wydarzeń z 3, 7 albo 14 dni, z liczbą dni do każdego.

Najbliższe wydarzenia z kalendarzy Home Assistanta (Google, CalDAV, lokalny…) na 14 dni, pogrupowane po dniach: wydarzenia całodniowe i kilkudniowe, godzina i miejsce, kolor każdego kalendarza i znacznik *teraz*. Najbliższe dzisiejsze wydarzenie widać też na ekranie Dom. Listę najbliższych wydarzeń na Domu włączysz w **Ustawienia → Karty na Domu → Kalendarz** (albo dodając `calendar` do listy `overview` w YAML); karta bierze te same kalendarze co zakładka (**Ustawienia → Dom → Kalendarze → Wybierz kalendarze**). Karta sama bierze wszystkie encje `calendar.*` (oprócz harmonogramu koszy) — albo wybierz je w `calendar`.

**Dzieci i gwiazdki (beta).** Trzeci widok do włączenia: zadania na dziś, gwiazdki i nagrody każdego dziecka. Zainstaluj z HACS bezpłatny dodatek [TaskMate](https://github.com/tempus2016/taskmate) i dodaj w nim dzieci, zadania i nagrody, a potem włącz widok w **Ustawienia → Kalendarze → Dzieci i gwiazdki**. Dziecko stuka **Zrobione**, rodzic **Zatwierdź**. Wspólny tablet zaloguj na zwykłe konto, bo administrator może zatwierdzać.

## Energia, Ochrona, Kosze

**Akcje w Ochronie.** Wybierz **Ochrona → Dostosuj → Dodaj akcję**, aby dodać encję Home Assistant typu `input_button` lub `button`. Jeśli zakładka Ochrona jest niedostępna, zacznij od **Ustawienia → Urządzenia → Ochrona**. W trybie Dostosuj przycisk **Edytuj** pozwala zmienić nazwę i ikonę oraz włączyć potwierdzenie drugim stuknięciem. Strzałki przy kafelkach zmieniają kolejność akcji. Przycisk **Start** wysyła pojedyncze polecenie do Home Assistant. Kafelek nie pokazuje stanu urządzenia po wykonaniu polecenia.

**Energia** — moc teraz, prąd, gaz i woda, cena, zużycie urządzeń oraz diagram przepływu energii z fotowoltaiką, siecią, magazynem i samochodem elektrycznym, gdy dostępne są odpowiednie dane. **Ochrona** — tryb ochrony, okna, wycieki, czad, ruch, kamery i baterie czujników (słabe na czerwono). **Kosze** — odbiory z [Waste Collection Schedule](https://github.com/mampfes/hacs_waste_collection_schedule): rysowane kosze w kolorach, „co wystawić”, kiedy i podpowiedź „wystaw w poniedziałek wieczorem”.

**Jak Aura liczy zakładkę Energia.** Moc na żywo pochodzi z czujników mocy w panelu Energia Home Assistanta. Czujniki wybrane w **Ustawienia → Czujniki energii** mają pierwszeństwo.
- **Dom = sieć + panele + magazyn**, chyba że wybierzesz własny czujnik poboru domu. Gdy brakuje któregoś odczytu, Aura pokazuje „—”, a nie zgaduje.
- **Sieć:** plus to pobór, minus to oddawanie. **Magazyn:** plus to rozładowanie, minus to ładowanie. Gdy czujnik liczy odwrotnie, stuknij obok niego **⇅**.
- **Dwa osobne czujniki** (pobór i oddawanie albo ładowanie i rozładowanie): użyj przycisku **Osobne czujniki: pobór i oddawanie**. Aura policzy różnicę.
- **Ten sam magazyn, panele albo sieć są dwa razy:** stuknij **Nie licz** przy czujniku z panelu Energia.
- Poniżej 5 W rysunek przestaje się ruszać, ale liczba zostaje.

| Energia | Ochrona | Kosze |
|---|---|---|
| ![](../screenshots/pl/energy.webp) | ![](../screenshots/pl/security.webp) | ![](../screenshots/pl/bins.webp) |

## Formuła 1

Z integracji [F1 Sensor](https://github.com/Nicxe/f1_sensor): odliczanie do wyścigu, plan weekendu w Twoim czasie, podium ostatniego wyścigu, klasyfikacje kierowców i zespołów, fakty o torze z rysunkiem toru jedną linią i pogoda na wyścig. W trakcie sesji **tryb na żywo**: stan toru w kolorze flagi, okrążenia, pozycje i komunikaty dyrekcji wyścigu. Szanuje tryb bez spoilerów.

![Formuła 1](../screenshots/pl/f1.webp)

## Piłka nożna

Dane z **[Team Tracker](https://github.com/vasqued2/ha-teamtracker)** (ESPN), **[Soccer Live](https://github.com/rononline/soccerlive)** (ESPN / API-Football) albo **[Football Hub](https://github.com/Adya84/ha-football-hub)** (FotMob / API-Football) — wszystkie dostępne za darmo w Marketplace (dawniej HACS): najbliższy mecz z odliczaniem i rysunkiem stadionu, **wynik na żywo** z minutą, ostatni wynik i **forma** (W/R/P) oraz **tabela ligi** wokół ulubionej drużyny i **terminarz** (automatycznie z Soccer Live, Football Hub albo z encji wpisanych w `football`). Drużyny mają tarcze Aury z inicjałami i kolorami; logo z integracji jest opcją.

Jak zacząć: zainstaluj **Team Tracker** i dodaj drużynę w Aurze (**Ustawienia → Sport → Dodaj drużynę** — administrator HA; Aura uruchamia kreator Team Tracker za Ciebie) albo zainstaluj **Soccer Live** lub **Football Hub** (świetne również dla lig nieobecnych w ESPN, np. polskiej **Ekstraklasy**) i dodaj klub w Home Assistant — zakładka **Piłka** pojawi się sama, bez YAML i bez duplikowania tej samej drużyny przy kilku integracjach naraz. W **Ustawieniach → Sport** wybierasz F1, piłkę, oba albo nic, ulubioną drużynę, **tryb bez spoilerów** i herby. Opcjonalny kafelek meczu może się pokazać w „Teraz” na Domu.

**Inne sporty.** Team Tracker obsługuje też futbol amerykański (NFL), koszykówkę (NBA), hokej (NHL), baseball (MLB), siatkówkę, tenis, golfa, MMA i inne. Każdy sport pokazuje mecz, wynik na żywo, formę i bilans; informacje na żywo zależą od sportu (NFL: akcja i piłka, MLB: auty, balle i strajki, bazy). Przy kilku drużynach zakładka pokazuje je wszystkie na górze, mecze na żywo najpierw, a kafelek na Domu pokazuje najbliższy mecz. W **Ustawieniach → Sport** każdy sport można wyłączyć na danym urządzeniu. Czujniki z tymi samymi polami co Team Tracker (np. integracja NFL) Aura znajdzie sama; inne integracje można opisać w `sport`.

![Piłka nożna](../screenshots/pl/football.webp)

## Osoby

Na górze *W domu 2/6* z chipem *W domu: …* (tylko gdy ktoś jest w domu) i przygaszonym *Poza domem: …*; długie listy są skracane (*Anna, Ben +4*). Karta dla każdej osoby: imię, zdjęcie, strefa, **bateria telefonu** (z informacją o ładowaniu, na czerwono, gdy jest słaba), a tuż pod nią **gdzie jest osoba**: nazwa strefy HA (Dom, Praca, Szkoła…) z adresem pod spodem, a poza strefami kod pocztowy i miejscowość z ulicą pod spodem. Stuknięcie otwiera osobę z mapą. Dane pochodzą z aplikacji Home Assistant (Companion). Opcjonalne **odczyty zdrowia** dla każdej osoby, np. tętno, SpO₂ albo kroki, pokazują się tylko po wskazaniu ich w konfiguracji. Wszystko jest wykrywane samo: Aura bierze `device_trackers` każdej encji `person.*`, znajduje telefon w rejestrze urządzeń i jego czujniki `battery_level`, `battery_state` i `geocoded_location` (bez rejestru szuka `sensor.<tracker>_battery_level` itd., a na końcu atrybutu `battery_level` trackera). Zakładka pojawia się tylko wtedy, gdy w HA są osoby albo zwierzęta. Ukryjesz ją przez `hidden_tabs: [persons]` albo `persons: false`.

**Adres jest domyślnie wyłączony**, bo pulpit na tablecie mogą widzieć goście. Włączysz go w Ustawienia → Dom → Osoby → *Adres na zakładce Osoby* albo przez `persons_address: true`. Osoba wpisana w YAML z własnym `location` zawsze go pokazuje.

W aplikacji Companion włącz czujniki **Poziom baterii**, **Stan baterii** i **Lokalizacja geokodowana** (Ustawienia → Aplikacja Companion → Zarządzaj czujnikami). Odczyty zdrowia na Androidzie dają czujniki Health Connect tej samej aplikacji (np. tętno, saturacja, kroki).

```yaml
persons:                       # opcjonalnie; domyślnie wszystkie person.* (albo lista `people`)
  - entity: person.anna
    name: Mama                 # opcjonalnie, domyślnie nazwa z HA
    battery: sensor.pixel_8_battery_level         # opcjonalnie; false ukrywa wiersz
    battery_state: sensor.pixel_8_battery_state   # opcjonalnie, do informacji o ładowaniu
    location: sensor.pixel_8_geocoded_location    # opcjonalnie; false ukrywa wiersz
    health:                    # opcjonalnie, widoczne tylko po wpisaniu
      - entity: sensor.pixel_8_heart_rate
        name: Tętno
      - entity: sensor.pixel_8_oxygen_saturation
        name: SpO₂
        icon: mdi:water-percent   # symbol Aury (heart, steps, water, moon, fire…) albo dowolna ikona mdi:
      - entity: sensor.pixel_8_daily_steps
        name: Kroki
        unit: kroków              # opcjonalnie, zastępuje jednostkę czujnika
  - person.ben                  # krótko: wszystko wykrywane samo
```

**Zwierzęta** pokazują się pod osobami, w osobnej części *Zwierzęta*, gdy w Home Assistant jest lokalizator zwierzęcia: obroża z GPS (Tractive, Weenect) albo klapka dla zwierząt (Sure Petcare). Karta zwierzęcia pokazuje, gdzie jest i od kiedy (*Poza domem od 14:20*, przy klapce *Na zewnątrz od 14:20*), baterię lokalizatora (od 20 % na czerwono z przypomnieniem o ładowaniu albo wymianie) i *Pokaż na mapie*, które otwiera lokalizator z mapą. Bez lokalizatora zwierzęcia nic się nie zmienia. Inny tracker, encję `person.*` założoną dla zwierzęcia albo czujnik obecności wybierzesz w Ustawienia → Dom → Osoby → *Zwierzęta*; tam też ukryjesz tę część. Osoba wybrana jako zwierzę nie liczy się do domowników.

```yaml
pets:                          # opcjonalnie; domyślnie lokalizatory zwierząt z HA. pets: false wyłącza
  - entity: device_tracker.minka_tracker
    name: Minka                # opcjonalnie, domyślnie nazwa z HA bez „Tracker”
    picture: /local/minka.jpg  # opcjonalnie
    battery: false             # opcjonalnie: czujnik baterii albo false, żeby ukryć wiersz
  - binary_sensor.felix        # krótka forma, np. klapka
```

![Osoby](../screenshots/pl/persons.webp)

## Multimedia

Osobna zakładka Multimedia z oknem odtwarzacza dla obsługiwanych głośników, soundbarów, odbiorników radiowych i amplitunerów. W zależności od funkcji urządzenia można wyświetlać okładkę i postęp odtwarzania, przewijać, regulować głośność, wyciszać oraz zmieniać kolejność losową i powtarzanie. Przyciski dostosowują się do możliwości zgłaszanych przez Home Assistanta. W pokoju to samo okno otwiera stuknięcie nazwy odtwarzacza.

**Przeglądanie i odtwarzanie.** Na zakładce **Multimedia** otwórz urządzenie i wybierz **Biblioteka multimediów**. Przycisk **Odtwarzacz** pozwala zmienić urządzenie podczas przeglądania. Aura automatycznie wykrywa zgodne odtwarzacze w Home Assistancie. Jeśli odtwarzacz na to pozwala, otwórz folder lub wyszukaj utwór, wykonawcę, album, playlistę, stację radiową albo podcast, a następnie wybierz **Graj**. Wyniki różnych rodzajów są podzielone nagłówkami, np. **Albumy** i **Utwory**. Kategorie, wyniki i formaty zależą od źródła oraz odtwarzacza. Jeśli odtwarzacz obsługuje kolejkę, dostępne są też przyciski **Odtwórz jako następny** i **Dodaj do kolejki**. Na urządzeniach bez biblioteki pozostają zwykłe przyciski sterowania. Okładki i logo są widoczne, gdy dostarcza je Home Assistant. Symbol zostaje zamiast obrazka, którego strona nie może bezpiecznie wczytać, na przykład spod adresu `http`, gdy Home Assistant jest otwarty przez `https`, oraz zamiast logo z publicznego katalogu stacji radiowych. Ich rozmiar wybierzesz, a także je ukryjesz, w **Ustawienia → Ten ekran → Okładki multimediów**. Wybór dotyczy też obrazka w odtwarzaczu; każde urządzenie pamięta własny wybór.

**Music Assistant.** Przy oficjalnej integracji Home Assistanta zgodny głośnik może udostępnić także **Ulubione** i **Kolejkę**. Ulubione pochodzą z biblioteki instancji Music Assistanta przypisanej do tego głośnika. Aby widzieć ulubione swojego konta Music Assistant, wpisz jego nazwę użytkownika w **Ustawienia → Urządzenia → Konto Music Assistant** (zapis na Twoim koncie Home Assistanta; pole widać, gdy integracja to obsługuje). Jeśli integracja udostępnia odpowiedni przycisk, można dodać do ulubionych bieżący utwór. Kolejka pokazuje bieżącą pozycję i pozycje zwrócone przez Home Assistanta. Niektóre wersje zwracają tylko bieżący i następny utwór. Użyj przycisku **Odśwież**, aby pobrać zmiany z innego urządzenia. Jeśli obok pozycji kolejki jest przycisk **Graj**, przechodzi on do tej pozycji w bieżącej kolejce.

Źródła multimediów i Music Assistanta skonfiguruj w Home Assistancie. Aura korzysta z uprawnień zalogowanego użytkownika. Przy ustawieniu **Tylko podgląd** dane są widoczne w zakresie udostępnianym przez Home Assistanta, a przyciski odtwarzania i innych zmian są ukryte. Lista może być pusta, a niedostępne źródło może zwrócić błąd. W Aurze nie trzeba dodawać YAML-a, skryptów ani osobnych danych logowania. Zawartość biblioteki, wyszukiwane hasła i wybrany odtwarzacz są przechowywane tylko do zamknięcia okna.

## Własne zakładki

W **Ustawienia → Zakładki w menu → Dodaj zakładkę** utworzysz do pięciu własnych zakładek. Możesz nadać im nazwę, ikonę i opcjonalny obrazek nagłówka, a następnie dodawać i układać kafelki encji w trybie Dostosuj. Przydadzą się do ogrodu, warsztatu czy ulubionych urządzeń. Własne zakładki zapisują się na koncie Home Assistanta. Szczegóły znajdziesz w sekcji [Zmiana urządzeń bez YAML](customise.md).

**Duplikowanie zakładki.** W **Ustawienia → Zakładki w menu** wybierz dwa nakładające się kwadraty obok edycji, wpisz nazwę i zapisz. Kopia otworzy się w trybie Dostosuj. Ma niezależny układ, ale steruje tymi samymi urządzeniami. Potrzebne jest jedno wolne miejsce.

**Nadchodzące wydarzenia i Zadania.** Na własnej zakładce wybierz **Dostosuj → Dodaj kafelek**, wskaż rodzaj kafelka i wybierz do dziesięciu kalendarzy lub list zadań. Każdy kafelek ma własny wybór. Widać cztery najbliższe wydarzenia. Okno zadań obsługuje tylko wybrane listy. Usunięcie kafelka zachowuje dane w Home Assistant.

**Historia i statystyki.** Wybierz **Dostosuj → Dodaj kafelek → Historia i statystyki**. Wskaż encję liczbową, opcjonalnie nadaj tytuł i wybierz 1, 3, 6, 12 lub 24 godziny, 7 lub 30 dni. Linia pokazuje średnie wartości pomiarów. Dla czujników z klasą stanu `total` lub `total_increasing` słupki pokazują zmianę obliczoną przez Home Assistant. Jeden punkt obejmuje pełną godzinę lub, dla dłuższych zakresów, 24 godziny. Stuknij punkt lub słupek, najedź myszą albo użyj strzałek, żeby zobaczyć wartość i dokładny okres. Brak danych pozostawia lukę. Gdy nie ma statystyk, wykres liniowy może korzystać z historii zapisanej przez Recorder. Słupki wymagają statystyk.

**Wykresy na żywo.** Dla zakresu od 1 do 24 godzin wybierz **Odczyt co** 5, 15, 30 lub 60 minut. Przydaje się przy pieczeniu, fotowoltaice i ładowaniu auta. **Bieżący, niepełny odcinek** pokazuje też to, co dzieje się teraz: jest jaśniejszy i odświeża się co minutę. Dane pochodzą z Rejestratora Home Assistanta, a nowy pomiar ma linię już po kilku minutach.

## Ustawienia

Motyw (jasny, ciemny, automatyczny — jasny od wschodu słońca, ciemny po zachodzie), **język** (jedna lista: jak w Home Assistant, Polski, English, Deutsch, Română, Nederlands, Français, Čeština, Svenska, Italiano, Ελληνικά, Dansk, ไทย, Slovenčina, Русский, Português, Español, Magyar, Українська), **animacje** (zawsze, stop po 2 min bez dotyku, wyłączone), **włączanie i wyłączanie zakładek** (zapamiętuje je każde urządzenie, jak motyw; `hidden_tabs` ustawia domyślne dla wszystkich), **gotowa konfiguracja** do skopiowania, **kopia ustawień** (do schowka albo jako plik `.json`, wczytanie z tekstu lub z pliku; kopia zapasowa Home Assistanta też je zawiera) i wejście do ustawień Home Assistanta.

![Ustawienia](../screenshots/pl/settings.webp)
