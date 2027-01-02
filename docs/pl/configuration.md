# Konfiguracja YAML i wszystkie opcje

[← Wróć do README](../../README.pl.md)

Na co dzień ta strona nie jest potrzebna. Jest dla osób, które chcą same wybrać każdą encję.

## Co Aura znajduje sama

Samo `type: custom:aura-domu` wystarczy, żeby zobaczyć cały pulpit. Karta buduje go z **obszarów Home Assistanta**:

| Co | Skąd |
|---|---|
| **Pokoje** | Każdy obszar: światła (także przełączniki z „światło / lamp / LED” w nazwie, oprócz gniazdek i nazw wskazujących inne urządzenie, np. czajnik albo wentylator), wentylatory, termostaty, multimedia, **kamery** (z podglądem), okna i drzwi, czujniki zalania, ruchu i czadu, oczyszczacze. Temperatura i wilgotność z czujnika pokojowego. Encje diagnostyczne i ukryte są pomijane.; roboty sprzątające oraz pralki, suszarki, zmywarki, ekspresy do kawy i piekarniki z czujnikiem stanu. Wykrywanie działa w każdym języku: Home Connect, Miele i podobne integracje rozpoznaje klucz tłumaczenia czujnika albo jego stany cyklu (`run`, `finished`…), nazwy urządzeń po polsku, angielsku i niemiecku są rozumiane, a modele Bosch/Siemens bez wymownej nazwy rozpoznaje kod modelu. Stan jest tłumaczony przez Home Assistant, a koniec programu pokazuje zdarzenie (*Zmywanie zakończone*, *Kawa gotowa*…). Karta AGD pokazuje drzwi, start, czas trwania, koniec, postęp, wybór programu ze Startem (tylko gdy urządzenie pozwala na zdalny start) oraz Stop/Pauzę w trakcie programu; wartości niedostępne w spoczynku są ukryte. Sprawdzone na prawdziwym sprzęcie ze zmywarką Siemens (Home Connect); pralki, suszarki, ekspresy, piekarniki oraz integracje Miele, SmartThings i LG ThinQ są pokryte testami na realistycznych zestawach encji, opinie z prawdziwych urządzeń mile widziane. |
| **Ochrona** | Okna, wycieki, czad, ruch, kamery i alarm ze wszystkich obszarów oraz baterie tych czujników.; zamki, bramy i drzwi garażowe; domownicy (`person`). |
| **Ogrzewanie** | Termostaty grzewcze (bez klimatyzatorów), jeden obieg na pokój, podłogówka osobno. Główny termostat rozpoznany po integracji (np. Nest, Ecobee, Tado). Gdy w HA nie ma źródła ciepła (integracji kotła ani pompy ciepła, termostatu sterującego kotłem jak Nest czy Ecobee, gazu w `energy_page`, encji nazwanej jak kocioł lub palnik), zakładka powstaje bez karty kotła (`system: rooms`) niezależnie od modelu termostatów i jest domyślnie ukryta, bo Klimat pokazuje już każdy termostat; włączysz ją w Ustawieniach → Zakładki w menu. **Ustawienia → Rodzaj domu** (Automatycznie / Dom z kotłem / Mieszkanie bez kotła) ma pierwszeństwo przed rozpoznaniem. |
| **Pogoda, Kalendarz, Kosze, F1** | Gdy masz encję pogody, kalendarz, Waste Collection Schedule (albo własne `bins.schedule`) albo F1 Sensor. |

> Przypisz urządzenia do obszarów (**Ustawienia → Obszary**), a pokoje ułożą się same.

## Gotowa konfiguracja

W zakładce **Ustawienia → Gotowa konfiguracja** zobaczysz wszystko, co karta dobrała, jako YAML:

- **Kopiuj** — wklej w edytorze YAML pulpitu (edycja pulpitu → ⋮) i dopasuj.

Potem zostaje tylko poprawić nazwy, dopisać urządzenia (pralka, drukarka, kuweta…) i usunąć to, czego nie chcesz.

## Własne pokoje w YAML

Gdy wpiszesz własną listę `rooms`, karta pokazuje **tylko te encje** — dokładnie tak, jak chcesz.

```yaml
type: custom:aura-domu
weather_entity: weather.home
climate_entity: climate.salon
power_entity: sensor.dom_moc
scenes: [scene.wieczor, scene.film, scene.dobranoc]
rooms:
  - id: salon
    name: Salon
    subtitle: Ciepłe światło. Dobry odpoczynek.
    temperature: sensor.salon_temperatura
    humidity: sensor.salon_wilgotnosc
    lights:
      - {entity: light.salon_sufit, name: Sufit}
      - {entity: switch.salon_lampa, name: Lampa}
    climate:
      - {entity: climate.salon, name: Termostat}
    media:
      - {entity: media_player.salon_tv, name: Telewizor}
    sensors:
      - {entity: binary_sensor.salon_okno, name: Okno, type: window}
```

Więcej przykładów:

| Plik | Co zawiera |
|---|---|
| [`examples/minimal.yaml`](../../examples/minimal.yaml) | Start bez konfiguracji |
| [`examples/aura-domu.yaml`](../../examples/aura-domu.yaml) | Pełny pulpit ze wszystkimi zakładkami |
| [`examples/rooms-and-devices.yaml`](../../examples/rooms-and-devices.yaml) | Pokoje i urządzenia: pralka, suszarka, drukarka 3D, kuweta, karmnik, oczyszczacz |
| [`examples/tabs.yaml`](../../examples/tabs.yaml) | Ogrzewanie, Energia, Ochrona, Kosze, F1, ukrywanie zakładek |
| [`examples/bins.yaml`](../../examples/bins.yaml) | Kosze bez integracji (kolor, pierwszy odbiór, co ile dni) |
| [`examples/calendar.yaml`](../../examples/calendar.yaml) | Zakładka Kalendarz: które kalendarze, nazwy, kolory, ile dni |

## Opcje karty

| Opcja | Opis |
|---|---|
| `title` | Nazwa w lewym górnym rogu (domyślnie „Aura domu”). |
| `name` | Imię w powitaniu (domyślnie z konta HA). |
| `greeting_entity` | Czujnik, którego stan jest całym powitaniem, np. szablon „Dzień dobry, Ania i Ben” dla tabletu na koncie technicznym. Także w Ustawienia → Dom i domownicy. |
| `weather_entity` | Encja pogody (domyślnie pierwsza znaleziona). |
| `climate_entity` | Termostat na kafelku *Klimat* na stronie Dom. |
| `power_entity` | Chwilowy pobór mocy domu (W lub kW). |
| `price_entity`, `price_cheap`, `price_expensive` | Cena prądu i progi kolorów „tanio / średnio / drogo”. |
| `scenes` | Sceny pod kulą: `scene.x` albo `{entity, name, icon}`. |
| `rooms` | Lista pokoi (niżej). Bez niej — pokoje z obszarów HA. |
| `climate` | Dodatkowe termostaty na zakładce Klimat: `[{entity, name}]`. |
| `heating_page`, `energy_page`, `security_page` | Zakładki Ogrzewanie, Energia, Ochrona — [`examples/tabs.yaml`](../../examples/tabs.yaml). |
| `football` | Zakładka Piłka nożna (Team Tracker z Marketplace, dawniej HACS). `{team: sensor.x, standings: sensor.y, fixtures: sensor.z}`: ulubiona drużyna oraz encje z tabelą ligi (lista `standings`) i terminarzem (lista `fixtures`). Bez tego Aura znajdzie je sama. Sport, drużynę, spoilery i herby wybierzesz w **Ustawienia → Sport**. |
| `sport` | Inne sporty i integracje. `teams`: dodatkowe czujniki drużyn. `sources`: czujnik innej integracji z `entity`, `sport` (np. `hockey`), `attributes` (pole Aury: atrybut czujnika, np. `team_name: home`, `opponent_name: guest`, `team_score: home_goals`, `opponent_score: guest_goals`, `date: start`) i `states` (`PRE`/`IN`/`POST`: stany czujnika, np. `IN: running`). `profiles`: nowy albo zmieniony sport bez nowego kodu, np. `handball: {name: Piłka ręczna, live: [{attribute: suspensions, label: Kary, format: pair}]}` (`format`: `text`, `pair` = team_X – opponent_X, `side`, `bases`, `pct`). |
| `energy_page.devices` | Własna lista urządzeń w zakładce Energia. Bez niej karta pokazuje urządzenia z panelu Energia w Home Assistant. `[]` ukrywa je. Gaz z panelu jest używany, jeśli nie ustawisz `gas_today_kwh` ani `gas_today_m3`. Każda pozycja: `{name, today, power, extra}`; `extra` (encja albo lista do 3) dodaje małe odczyty pod kafelkiem, np. temperaturę wody. Bez YAML: stuknij kafelek urządzenia i dodaj chipy. |
| `energy_page.flow_diagram` | `true` pokazuje diagram przepływu energii pod nagłówkiem zakładki Energia, `false` go ukrywa. Domyślnie widać go tylko przy małym albo ukrytym nagłówku, bo duży nagłówek ma te same liczby. Bez YAML: **Ustawienia → Czujniki energii → Diagram przepływu energii**. |
| `energy_page.flow_devices` | Własne odbiorniki na diagramie przepływu energii, jako osobne gałęzie domu: `[{name: Ohmpilot, power: sensor.ohmpilot_power, icon: mdi:water-boiler}]`. Na diagramie mieszczą się 4, kolejne są kafelkami. Bez YAML: **Ustawienia → Czujniki energii → Odbiorniki na diagramie**. |
| `energy_page.costs` | Opcjonalne `energy_page.costs` zawiera `price`, `currency`, `grid`, `home`, `cost` i `devices`. `costs: false` wyłącza sekcję. Grid i home to identyfikatory statystyk energii. Cost i mapowanie urządzeń wskazują narastające statystyki pieniężne, bez stawek chwilowych i mocy. |
| `energy_page.invert` | Czujniki mocy liczące odwrotnie (np. magazyn, który pokazuje plus przy ładowaniu). To samo co przycisk ⇅ w **Ustawienia → Czujniki energii**, gdzie wybierzesz też czujniki mocy bez YAML. |
| `energy_page.grid_import_power`, `grid_export_power`, `battery_charge_power`, `battery_discharge_power` | Dla falowników (np. Growatt), które podają pobór i oddawanie do sieci albo ładowanie i rozładowanie magazynu jako dwa dodatnie czujniki. Aura sama liczy różnicę, bez pomocniczych czujników netto. Listy łączą się w pary według kolejności (kilka sieci albo magazynów). Gdy ustawisz też `grid_power` / `battery_power`, wygrywają one. To samo w **Ustawienia → Czujniki energii → Osobne czujniki**; falownik z obiema parami Aura znajduje sama. Gdy panel Energia HA ma już dwa czujniki mocy dla sieci albo magazynu, Aura używa ich bez ustawień. |
| `energy_page.solar_zero_at_night` | Opcjonalna lista identyfikatorów czujników mocy PV, np. `[sensor.inverter_solar_power]`, dla falowników, które wyłączają się po zachodzie słońca, gdy przestają produkować energię. Gdy Home Assistant zgłasza `below_horizon` dla `sun.sun`, Aura przyjmuje 0 W dla czujnika z listy w stanie `unavailable` tylko przy obliczaniu bieżącej mocy domu. Pomiar z sieci i pozostałych skonfigurowanych źródeł nadal jest wymagany. Odczyt PV nadal jest niedostępny, a dzienne statystyki energii się nie zmieniają. |
| `energy_page.forecast` | Kafelek prognozy PV na zakładce Energia: dziś, reszta dnia, jutro i pojutrze, obok tego, co panele dały dotąd (z panelu Energia HA). Aura sama znajduje **Forecast.Solar**, **Solcast** i **Open-Meteo Solar Forecast** (kilka połaci Forecast.Solar sumuje). Własne czujniki: `{today, remaining, tomorrow, day_3, power_now, next_hour}` (kWh albo W). `forecast: false` ukrywa kafelek; każdy może go też wyłączyć w **Ustawienia → Prognoza PV**. |
| `energy_page.ev` | Samochody: `[{name, soc, power, range, charging}]`. Tesle i inne auta w HA są wykrywane same. Dodaj dowolne z `subtitle, charge_limit, time_to_full, energy_added, plugged_in, state, shift_state, speed, location, locked, sentry, openings {etykieta: encja}, inside_temp, outside_temp, climate_on, tyres {fl, fr, rl, rr}, tyre_unit (bar, psi, kpa), tyre_warnings, odometer, software, update, charger_status, image`, a zakładka Energia pokaże pełną kartę auta z rysunkiem i animacją ładowania oraz jazdy. Własny obrazek auta: **Ustawienia → Energia → Obrazek auta** (plik z folderu `www`, np. `/local/auto.png`) albo `image` w YAML. Statystyki ładowania (opcjonalnie, z gotowych czujników HA; wybierzesz je też w **Ustawienia → Energia**, a ten wybór ma pierwszeństwo przed YAML): `charge_energy`, `charge_cost`, `charge_sessions`, `charge_solar`, `charge_grid` i `charge_period` (`daily`, `weekly`, `monthly`, `yearly` albo własny podpis, np. `poprzedni miesiąc`); średni koszt za kWh pokazuje się tylko, gdy koszt i energia są z tego samego okresu. Wpis bez `soc` (np. wspólna ładowarka) pokazuje same statystyki, podpisane jako ładowarka. `card: false` zostawia mały kafelek; `ev: false` ukrywa auta. |
| `heating_page.boiler_on_power` | Gdy `boiler:` to czujnik mocy (np. Shelly 1PM), kocioł liczy się jako grzejący dopiero powyżej tylu watów. Domyślnie 30. `pump_name` nadaje wierszowi `pump:` własną nazwę. Gdy jest `pump:`, aktywne obiegi idą za pompą, więc palnik włączający się i wyłączający nie miga obiegami. Kafelek „Gaz dziś” pokazuje się tylko, gdy jest gaz (`gas_kwh`, `energy_page.gas_today_kwh`, `energy_page.gas_today_m3` albo gaz w panelu Energia HA). `comfort` / `eco` (domyślnie 22/21 i 18/18 °C) są wysyłane do wszystkich termostatów przy drugim stuknięciu, więc dopasuj je do swoich obecnych presetów. |
| `heating_page.pumps`, `rooms[].pump` | Opcjonalne. Podaj w `pumps` dwie różne encje pomp (`entity` i opcjonalnie `name`), a w każdym przypisanym pokoju ustaw `pump`. Obieg przypisanego pokoju jest aktywny tylko wtedy, gdy jego pompa pracuje. Brak lub niedostępność pompy oznacza brak wskazania przepływu. Pokoje bez przypisania zachowują dotychczasowe działanie, w tym w trybie kotła korzystanie ze stanu palnika, gdy głównej pompy `pump` nie skonfigurowano lub jest niedostępna. |
| `heating_page.heat_pump` | Opcjonalne, domyślnie wyłączone. Dodaje kafelek pompy ciepła w zakładce Ogrzewanie (to samo bez YAML: Ustawienia → Pompa ciepła). Każdy klucz to jeden wiersz: `status`, `power`, `modulation`, `flow_temp`, `return_temp`, `flow_target`, `hot_water` (`water_heater` albo czujnik temperatury), `energy_today`, `heat_today`, `cop`, `defrost`, `aux_heater`, `fault`. Dwa dalsze klucze dają stan zamiast wiersza: `compressor` (grzeje albo czuwa) i `dhw_valve` (grzanie CWU albo CO). Pominięte wiersze Aura uzupełnia tylko wtedy, gdy pasuje dokładnie jeden czujnik pompy (po nazwie w kilku językach, np. zasilanie / Vorlauf, powrót / Rücklauf, odszranianie / Abtauung, usterka / Störung, albo to samo urządzenie w HA); inaczej wiersz czeka na wybór w Ustawieniach. Bez `cop` Aura liczy COP z dziś: `heat_today` / `energy_today`. Bez `boiler:` o stanie grzeje / czuwa decyduje `power` pompy (powyżej 50 W albo `boiler_on_power`). Gdy masz też kocioł, wybierz Ustawienia → Ogrzewanie → Pompa ciepła → **Kocioł i pompa obok siebie**: każde źródło dostaje własną kartę, termostat i czujniki. **Pracuje od** to moc (W), od której pompa liczy się jako pracująca. |
| `heating_page.system` | `boiler` (domyślnie przy własnym `heating_page`): karta kotła, obiegi i czas pracy kotła. `rooms`: same termostaty pokojowe, dla mieszkania albo ciepła sieciowego bez kotła w HA. `auto`: wybór jak w konfiguracji automatycznej. Ustawione tutaj ma pierwszeństwo przed Ustawieniami → Rodzaj domu. |
| `heating_page.hide_tiles` | Kafelki, których ma nie być w zakładce Ogrzewanie: `modes` (Tryb ogrzewania), `runtime` (Praca kotła dziś), `plan` (Plan ogrzewania). Domyślnie wszystkie widoczne. **Ustawienia → Kafelki w zakładce Ogrzewanie** ukrywają dodatkowe kafelki dla konta HA albo z powrotem pokazują kafelek ukryty tutaj. |
| `bins` | `{calendar, sensor, types, kinds, schedule, today_until}` — Waste Collection Schedule jest wykrywany sam. `kinds`: własna nazwa, kolor i ikona dla rodzaju odpadów (też w **Ustawienia → Rodzaje odpadów**), zob. [`examples/bins-kinds.yaml`](../../examples/bins-kinds.yaml). `today_until: "12:00"`: od tej godziny dzisiejszy odbiór jest zakończony i widać następny (domyślnie cały dzień; także w **Ustawienia → Dzisiejszy odbiór**). `calendar` to jeden kalendarz albo lista (np. osobny kalendarz dla każdego koloru kosza); także w **Ustawienia → Kalendarze koszy**. **Bez integracji?** Użyj `schedule`: lista koszy z `color`, `type`, `start` (pierwszy odbiór) i `every` (co ile dni) albo `weeks`, albo pojedyncze `dates` — zobacz [`examples/bins.yaml`](../../examples/bins.yaml). Bez YAML: przypomnienie na Domu o wybranej godzinie (**Ustawienia → Dom → Komunikaty na Domu → Kosze do wystawienia**) oraz co jest wyżej w Kalendarzu, kosze czy wydarzenia (**Ustawienia → Dom → Kosze**). |
| `f1` | Nadpisanie encji F1 Sensor, np. `{led: automation.flagi_f1}`. |
| `calendar` | `{entities, days}` — kalendarze zakładki Kalendarz (`entity`, `name`, `color`), domyślnie wszystkie `calendar.*` oprócz harmonogramu koszy; `days` 1–60 (domyślnie 14); `calendar: false` wyłącza zakładkę. **Dodaj wydarzenie** w tej zakładce dodaje do każdego pokazanego kalendarza, do którego Home Assistant może zapisywać; domyślny wybierasz w **Ustawienia → Dom → Kalendarze → Kalendarz dla nowych wydarzeń**. |
| `light_switches` | Przełączniki, które sterują światłem, ale nie są rozpoznawane automatycznie (nie mają w nazwie „światło / lampa / LED” albo to lampa w inteligentnym gniazdku), np. `[switch.sonoff_1, switch.kuchnia_sciana]`. Pokazują się jako światła w swoim obszarze, obok tych rozpoznanych po nazwie. Każdy musi mieć przypisany obszar. Przy własnej liście `rooms` dopisz przełącznik do `lights` w danym pokoju. |
| `security_page` | Własna sekcja Ochrona (`windows`, `motion`, `leaks`, `co`, `locks`, `cameras`, `alarm`…). Dym, czad, gaz i zalanie zawsze włączają stały alarm, nawet jeśli czujnika tu nie ma. Nie dotyczy to czujników ukrytych w Home Assistancie, chyba że je tu wpiszesz. Czujniki `safety` i `tamper` włączają stały alarm tylko wtedy, gdy są tu wpisane. |
| `security_page.alarm` | Jedna encja `alarm_control_panel` albo lista, np. sekcje Jablotron (`[alarm_control_panel.dom, {entity: alarm_control_panel.garaz, name: Garaż}]`). Przy kilku zakładka Ochrona pokazuje chip dla każdej sekcji, duży napis wspólny stan („Uzbrojone 2/3”, gdy się różnią), a alarm w którejkolwiek sekcji włącza alarm. Bez YAML Aura znajduje wszystkie centrale. |
| `exclude_lights` | Encje, które nigdy nie mają być światłem ani być sterowane razem ze światłami, np. `[switch.czajnik_led]`. Ma pierwszeństwo przed `light_switches` i `lights` w pokoju. |
| `overview` | Które kafelki „Teraz” pokazać na ekranie Dom i w jakiej kolejności, np. `[lights, climate, covers, security]`; domyślnie `[lights, climate, energy, security, covers]` (kafelki bez danych same się chowają). |
| `task_lists` | Listy zadań dla karty **Zadania** na Domu, np. `[todo.obowiazki, todo.rodzina]`. Bez tego (i bez wyboru w **Ustawieniach**) karty nie ma. Wybór w Ustawieniach ma pierwszeństwo na tym koncie HA. Jeśli ustawiasz własną listę `overview`, dopisz do niej `tasks`. |
| `home_header` | Domyślna górna część Domu: `auto` (domyślnie, dopasowuje się do niskich, szerokich ekranów), `full`, `compact` albo `hidden`. Wybór w **Ustawienia → Menu i wygląd → Menu i ekran Domu** ma pierwszeństwo na danym urządzeniu. |
| `scale` | Domyślna wielkość całej karty w procentach: `80`, `90`, `100` (domyślnie), `110` albo `120`. Wybór w **Ustawienia → Menu i wygląd → Menu i ekran Domu** ma pierwszeństwo na danym urządzeniu. |
| `covers_bar` | Ustaw `false`, aby ukryć „Otwórz wszystkie / 50% / Zamknij wszystkie” na zakładce Rolety dla wszystkich (domyślnie widoczne). Każdy może też ukryć je u siebie: **Dostosuj** na tej zakładce → **Przyciski wszystkich rolet**. |
| `room_menu` | Ustaw `true`, aby pokazać szybkie menu na kafelkach pokoi (domyślnie wyłączone). Stuknięcie małej ikony albo przytrzymanie żarówki otwiera okrągłe menu świateł, temperatury lub rolet. Menu rolet otwiera i zamyka też lamele żaluzji oraz pokazuje pierwszy wpis `switches` rolety (patrz `covers`), jeśli w pokoju jest jedna taka roleta. Nigdy nie ma w nim bram, drzwi, zamków ani nierozpoznanych napędów. Wybór w **Ustawienia → Menu i wygląd → Menu i ekran Domu** ma pierwszeństwo na danym urządzeniu. |
| `hidden_tabs` | Ukryte zakładki: `rooms`, `climate`, `heating`, `covers`, `media`, `weather`, `calendar`, `energy`, `security`, `persons`, `bins`, `f1`, `football`. |
| `confirm_toggles` | Pytaj przed przełączeniem (stuknij ponownie w ciągu 5 s): `true` dla wszystkich świateł i przełączników albo lista encji, np. `[light.hall, switch.heater]`. Możesz to też włączyć dla jednego urządzenia w karcie: **Dostosuj** → stuknij urządzenie → **Pytaj przed przełączeniem**. Domyślnie wyłączone. Dla szybkiej akcji pod kulą użyj kłódki w **Ustawienia → Dom → Dom i domownicy → Szybkie akcje**. |
| `brightness_presets` | Domyślne szybkie poziomy jasności dla świateł ze ściemnianiem (1–100%, najwyżej 12): lista dla wszystkich takich świateł, np. `[10, 50, 100]`, albo poziomy dla każdego światła, np. `{light.sypialnia: [1, 3, 10]}`. Domyślnie wyłączone. Poziomy ustawione w **Dostosuj** mają pierwszeństwo na tym koncie HA; usunięcie tam wszystkich chowa przyciski. |
| `media_pins` | Odtwarzacze domyślnie przypięte do Domu, np. `[media_player.radio_kuchnia]` (najwyżej 3). Wybór w zakładce Multimedia ma pierwszeństwo na danym urządzeniu. |
| `tab_order` | Domyślna kolejność zakładek, np. `[energy, rooms, climate]`. Pozostałe zakładki są dalej w zwykłej kolejności. Dom jest zawsze pierwszy, a Ustawienia ostatnie. Wybór w **Ustawienia → Zakładki w menu** ma pierwszeństwo na danym urządzeniu. |
| `managed` | Układ zapisany w YAML karty, np. żeby zmieniać go skryptem albo narzędziem: `entities`, `rooms`, `home`, `navigation`, `customTabs`, `security`, `people`, w tej samej postaci co wspólna konfiguracja pulpitu. Sekcja podana tutaj ma pierwszeństwo przed wspólną konfiguracją i ustawieniami urządzenia, a w Aurze nie można jej zmienić. Zastępuje całą sekcję każdego użytkownika: jeśli `entities` nazywa jedną lampę, wszystkie nazwy, pokoje i ukrycia urządzeń ustawione w Aurze nie działają, dopóki ona tam jest. Nic nie jest usuwane i wszystko wraca po usunięciu sekcji. Błędna sekcja jest pomijana z ostrzeżeniem w konsoli przeglądarki. Ta opcja nie jest potrzebna: wszystko to można też ustawić w Aurze. Przykład: `managed: {customTabs: {own1: {name: Auto, icon: 'mdi:car', tiles: {add: [lock.auto]}}}}`. |
| `notices` | Pasek komunikatów na Domu. `false` wyłącza go; `{ha: false, open: false, done: false}` wyłącza pojedyncze źródła; `open_minutes: 5` — po ilu minutach pokazać otwarte okno albo drzwi; `updates: true` dodaje dostępne aktualizacje Home Assistanta (tylko administratorzy, domyślnie wyłączone); `done_keep: true` zostawia koniec programu AGD do zamknięcia (inaczej 12 godz., także gdy czujnik pokazuje „finished” tylko kilka minut); `entities: [binary_sensor.skrzynka, {entity: input_boolean.goscie, text: "Goście w domu"}]` dodaje własne; `notices: [sensor.moje_komunikaty]` to skrót tylko dla własnych źródeł (zob. [Własne komunikaty](#własne-komunikaty)). Wybór w Ustawieniach ma pierwszeństwo. |
| `event_entities` | Własne zdarzenia na kuli: `{sensor.x: {to: "done", title: "…", text: "…"}}`. |
| `nav` | Układ menu: `top` (domyślnie), `side` (pasek z ikonami po lewej, od 760 px szerokości) albo `bottom` (dolny pasek na telefon z „Więcej”). Każde urządzenie może to zmienić w **Ustawienia → Menu**. Bez wyboru telefon, który otwiera Aurę pierwszy raz, dostaje dolny pasek, a inne urządzenia menu na górze. |
| `nav_bottom` | Cztery zakładki dolnego paska, np. `[home, rooms, heating, energy]`; reszta jest pod „Więcej”. |
| `air_quality` | `{entities: [...]}` — czujniki jakości powietrza na zewnątrz dla zakładki Pogoda; pozycja to ID encji albo `{entity, type, name}`, `type`: `aqi`, `pm25`, `pm10`, `pm1`, `nitrogen_dioxide`, `ozone`, `sulphur_dioxide`, `carbon_monoxide`; domyślnie wykrywane z GIOŚ, Airly, Nettigo Air Monitor, Sensor.Community, WAQI, AirVisual, OpenWeatherMap, InPost Air… (zobacz [Jakość powietrza](#jakość-powietrza)); `false` wyłącza. |
| `kiosk` | `true` = pełny ekran: bez paska i menu bocznego Home Assistanta, gdy pulpit z Aurą jest otwarty (domyślnie wyłączony). Na danym urządzeniu można to zmienić w **Ustawienia → Pełny ekran**. `?disable_km` w adresie pokazuje menu. |
| `screensaver` | Po ilu sekundach bez dotyku włączyć wygaszacz ekranu (10–86400, domyślnie wyłączony). Na danym urządzeniu: **Ustawienia → Wygaszacz ekranu**. **Powrót na stronę startową** w tym samym miejscu wraca na tę stronę po 1, 2, 5 lub 10 minutach bez dotyku (domyślnie wyłączony). Którą zakładkę wtedy pokazać i od której Aura zaczyna, ustawia **Strona startowa** w **Ustawienia → Menu i ekran Domu** (domyślnie Dom). |
| `screensaver_style` | `clock` (kula i orbita, domyślnie), `station` (stacja i pogoda), `horizon` (horyzont), `oled` (minimalny, czarny OLED) albo `black` (czarny ekran). |
| `home_columns` | Liczba kolumn na ekranie Dom na szerokim ekranie (`auto`, `3`, `4` albo `5`; domyślnie `auto`). Na danym urządzeniu można to zmienić w **Ustawienia → Menu i wygląd → Menu i ekran Domu → Kolumny na Domu**. Na telefonie zawsze zostają 2 kolumny. |
| `pollen` | `{entities: [...]}` — pyłki na zakładce Pogoda; domyślnie wykrywane z integracji pyłków w Home Assistant (DWD Pollenflug, Google Pollen, AccuWeather, Tomorrow.io, Polleninformation.at…). Bez nich Ustawienia → Dom → Pogoda → Pyłki z internetu (albo `{web: true}`) pobiera pyłki z Open-Meteo dla lokalizacji domu (tylko Europa, wysyła zaokrągloną lokalizację do Open-Meteo, domyślnie wyłączone); `false` wyłącza. |
| `idle_animations` | Po ilu sekundach bez dotyku zatrzymać animacje w pętli (domyślnie `120`; `0` = zawsze w ruchu; `false` = bez animacji w pętli). Dotyk, dzwonek albo alarm je budzi. Na danym urządzeniu można to zmienić w **Ustawienia → Animacje**. |
| `persons` | Zakładka **Osoby**: lista `{entity, name, battery, battery_state, location, health}`; każde pole poza `entity` jest opcjonalne i wykrywane z aplikacji Companion; `false` wyłącza zakładkę. Domyślnie lista `people` albo wszystkie `person.*`. |
| `persons_header` | Góra zakładki Osoby: `auto` (domyślnie: *W domu 2/6* z chipem *W domu: …* i przygaszonym *Poza domem: …*, skrócone np. *Anna, Ben +4*), `summary` (sama liczba) albo `none` (bez obrazka). Wybór z koła zębatego obok tytułu wygrywa na danym ekranie. |
| `persons_address` | `true` pokazuje ulicę i miasto na kartach Osób. Domyślnie wyłączone; także w Ustawienia → Dom → Osoby. |
| `persons_since` | `true` dopisuje na kartach Osób, od kiedy osoba jest w danej strefie (*Poza domem od 08:25*). Domyślnie wyłączone. |
| `people` | Domownicy do chipu na ekranie Dom (*W domu 3/4*) i na zakładce Ochrona; domyślnie wszystkie `person.*`; `people: false` je ukrywa. |
| `language` | `pl`, `en`, `de`, `ro`, `nl`, `fr`, `cs`, `sv`, `it`, `el`, `da`, `th`, `sk`, `ru`, `pt`, `es` albo `hu`. Domyślnie język z profilu użytkownika HA, a gdy nie jest dostępny, `en`. Wybór w **Ustawienia → Język** na danym urządzeniu ma pierwszeństwo. |
| `labels` | Opcjonalne tłumaczenia własnych nazw i opisów, np. `labels: {en: {Salon: Living room}}`. Kluczem jest dokładny oryginalny napis. Bez wpisu karta pokazuje oryginał. |
| `load_font` | `false` wyłącza dołączoną czcionkę Inter Tight; Aura używa wtedy czcionki systemowej. Czcionka wczytuje się z Twojego Home Assistanta, nigdy z Google. |

## Pokój (`rooms[]`)

| Opcja | Opis |
|---|---|
| `id`, `name`, `subtitle` | Identyfikator (adres `#pokoje/id`), nazwa i podpis. |
| `temperature`, `humidity` | Czujnik albo `climate.*` (bierze `current_temperature`), albo `encja#atrybut`. |
| `lights` | `{entity, name, type}` — `type: fan` = pokazane, ale nieliczone jako światło. Okienko włączonego światła ma też jego efekty (`effect_list`), jeśli podaje je Home Assistant. |
| `sockets` | `{entity, name, power}` — gniazdka: włącz / wyłącz i pobór mocy (`power` albo czujnik mocy tego samego urządzenia). Bez tej opcji Aura dodaje gniazdka znalezione w obszarze HA o tym samym id albo nazwie (bez tych już wpisanych w `rooms`); `sockets: []` to wyłącza. |
| `climate` | `{entity, name, note}` — termostaty i klimatyzacje. |
| `media` | `{entity, name, volume_entity, speaker}` — odtwórz / pauza i głośność. |
| `covers` | `{entity, name, type}` — pozycja i ▲ ■ ▼ według możliwości encji. Dla rolety opcjonalnie `status` (encja, której stan widać na kafelku) i `switches` (`[{entity, name}]`: `switch`, `input_boolean` albo `button`, widoczne w okienku), np. dla automatycznej osłony przed słońcem. Pierwszy `switch` albo `input_boolean` jest też w okrągłym menu pokoju, jeśli tylko jedna roleta w pokoju ma te opcje. Bez YAML: **Dostosuj → roleta → Dodatkowy stan** i **Dodatkowe przyciski** (najwyżej 4). Dla lameli żaluzji karta używa danych z Home Assistanta (`open_tilt_position`, `closed_tilt_positions` i kąty lameli). Jeśli lamele są zamknięte przy 0 **i** przy 100, a poziome przy 50, ale encja podaje coś innego, wybierz **50%** w **Dostosuj → roleta → Lamele są otwarte (poziomo) przy** albo dodaj `tilt_range: 180`. Dla wejścia lub wjazdu użyj `type: gate`, `garage` albo `door`. Używaj `type: shade` **tylko** dla rolety, której karta nie rozpoznaje. Nigdy nie ma to pierwszeństwa przed klasą bramy, garażu lub drzwi z Home Assistanta ani przed listą `locks`. |
| `floor` | Nazwa piętra do grupowania na zakładce Pokoje (w trybie automatycznym z piętra obszaru HA). |
| `cameras` | `{entity, name, refresh}` — podgląd z kamery (domyślnie odświeżany co 30 s albo co `refresh` sekund, 5–300; ustawienie ogólne w **Ustawienia → Pokoje i piętra** albo `camera_refresh: 10`); stuknięcie otwiera obraz na żywo. Także w `security_page.cameras` jako `entity`. |
| `sensors` | `{entity, name, type, icon}` — `type`: `window`, `leak`, `motion`, `co`, `battery`, `pm`, `aq`. `icon` to dowolna ikona `mdi:`, np. `mdi:truck-delivery`. Bez YAML: **Dostosuj → urządzenie → Ikona**. |
| `devices` | `{type, name, status, …}` — `type`: `washer`, `dryer`, `dishwasher`, `coffee`, `oven`, `vacuum`, `mower`, `printer`, `purifier`, `water_heater`, `irrigation`, `pet_feeder`, `litter_box` (`vacuum` bierze encję `vacuum.*` i pokazuje Sprzątaj / Wstrzymaj / Do stacji według możliwości robota; stuknięcie nazwy otwiera okno, w którym jest też moc ssania i „Znajdź robota”, jeśli robot je obsługuje. Jeśli robot umie sprzątać według obszarów, a jego pokoje są przypisane do obszarów w Home Assistant (ustawienia encji odkurzacza), w oknie są też pokoje wybranej mapy jako przyciski; można je ukryć w „Dostosuj”. Opcjonalne `bin_full: binary_sensor.…` pokazuje na karcie komunikat o pełnym pojemniku, gdy czujnik ma stan `on`; `mower` bierze encję `lawn_mower.*` i tak samo pokazuje Koś / Wstrzymaj / Do stacji); dowolne pola z encjami (`remaining`, `progress`, `filter`…) pokazują się jako wiersze; `switches`, `problems` i przyciski (`pause`, `resume`, `stop`, `feed`, `clean`, `power`, `light`). W `switches` (`[{entity, name}]`) i w przyciskach może być `switch`, `light`, `fan`, `input_boolean`, `button`, `input_button`, `scene` albo `script`. |

W `rows` można dodać wiersze z odczytami, np. `{entity: sensor.pralka_faza_programu, label: Program}`. Gdy pole `label` jest pominięte, Aura używa nazwy encji. Dotychczasowe pola, takie jak `remaining`, działają nadal. Aura pokazuje tłumaczenia stanów czujników typu enum z Home Assistanta, a gdy ich brakuje, wyświetla stan w dotychczasowy sposób. Wiersz z `select` albo `input_select` ma listę wyboru, a z `number` albo `input_number` przyciski − / + zgodne z `min`, `max` i `step` encji; stuknięcie wartości otwiera ją w Home Assistant. Urządzenia tylko do podglądu pokazują tekst.

Wbudowane pola urządzeń (dostają przetłumaczoną etykietę albo przyciski akcji):

| Grupa | Pola |
|---|---|
| AGD (`washer`, `dryer`, `dishwasher`, `coffee`, `oven`) | `remaining`, `progress`, `end_time`, `start_time`, `duration`, `stage`, `program`, `temperature`, `door`, `water_full` |
| Odkurzacz, kosiarka i oczyszczacz (`vacuum`, `mower`, `purifier`) | `battery`, `bin_full`, `water_full`, `pm25`, `filter` |
| Drukarka 3D (`printer`) | `progress`, `remaining`, `layer`, `total_layers`, `task`, `nozzle`, `nozzle_target`, `bed`, `bed_target` |
| Zwierzęta (`pet_feeder`, `litter_box`) | `portions`, `last`, `visits`, `weight`, `uses`, `battery`, `bin_full` |
| Przyciski i listy | `pause`, `resume`, `stop`, `clean`, `feed`, `power`, `light`, `switches`, `problems`, `rows` (`[{entity, label}]`) |

## Własne komunikaty

Wszystko, co da się zapisać w szablonie, może trafić do paska komunikatów, np. ostrzeżenia pogodowe albo „brama otwarta”. Czujnik dodajesz skrótem `notices: [sensor.moje_komunikaty]`, w `notices.entities` albo w **Ustawieniach → Komunikaty na Domu**.

- Encja `on`/`off` (czujnik binarny, `input_boolean`, przełącznik) pokazuje się, gdy jest włączona.
- Czujnik z tekstem pokazuje swój stan, chyba że stan jest pusty, `off`, `none`, `ok` albo `0`.
- Czujnik z **listą** pokazuje jeden komunikat na każdy wpis. Lista jest czytana z atrybutu `notices` (także `messages`, `warnings`, `alerts`, `items`), z atrybutu podanego w `attribute:` albo z listy JSON w stanie. Wpis to tekst albo `{title, text, severity, icon}`; wystarczy też sam `text`, a na tekst działa również `message`/`description`, na ważność `level`.
- `severity: warning` barwi ikonę na pomarańczowo, `severity: alert` na czerwono i stawia komunikat na początku. `icon` to ikona `mdi:` albo jedna z ikon Aury. Oba da się też ustawić dla całej encji w YAML.
- Pasek sam ustawia kolejność w trzech stopniach, bez konfiguracji: najpierw alarmy, potem ostrzeżenia (np. długo otwarte okno), potem reszta. Czujniki binarne dostają ważność od swojego typu: dym, gaz, czad, zalanie to alarm; problem, drzwi, okno to ostrzeżenie.
- × ukrywa komunikat na tym koncie, aż zmieni się jego treść.

```yaml
template:
  - triggers:
      - trigger: state
        entity_id: [cover.brama, binary_sensor.ostrzezenie_burza]
      - trigger: homeassistant
        event: start
    variables:
      notices: >
        {% set n = [] %}
        {% if is_state('cover.brama', 'open') %}
          {% set n = n + [{'title': 'Brama otwarta', 'icon': 'mdi:gate-open', 'severity': 'warning'}] %}
        {% endif %}
        {% if is_state('binary_sensor.ostrzezenie_burza', 'on') %}
          {% set n = n + [{'title': 'Ostrzeżenie przed burzą', 'text': state_attr('binary_sensor.ostrzezenie_burza', 'headline'), 'severity': 'alert'}] %}
        {% endif %}
        {{ n }}
    sensor:
      - name: Moje komunikaty
        unique_id: moje_komunikaty
        state: "{{ notices | count }}"
        attributes:
          notices: "{{ notices }}"
```

Lista powstaje raz w `variables`, więc stan (liczba komunikatów) i atrybut zawsze się zgadzają. W `entity_id` wpisz encje, od których zależą komunikaty.

```yaml
notices:
  entities:
    - sensor.moje_komunikaty
    - {entity: sensor.ostrzezenia_dwd, attribute: warnings, severity: warning, icon: mdi:weather-lightning}
```

## Szczyt mocy

W **Ustawieniach → Czujniki energii → Szczyt mocy** wybierz co najmniej jeden czujnik z Home Assistant ze średnią mocą od początku okresu (`current`) lub prognozowaną średnią na koniec okresu (`forecast`). Kafelek w zakładce **Energia** pokazuje przede wszystkim prognozę. Gdy jej brakuje, pokazuje bieżącą średnią. Możesz dodać średnią z poprzedniego okresu (`last`) i największą średnią w tym miesiącu (`month_max`). Wartości oblicza HA. Moc chwilowa i suma zużytej energii to inne pomiary.

Użyj encji `sensor`, `number` lub `input_number` z jednostką W, kW lub MW. Podaj dodatni limit w kW albo wybierz encję limitu, która ma pierwszeństwo. Ostrzeżenie pojawia się od ustawionego progu (5–100%, domyślnie 80%). Kolor czerwony oznacza przekroczenie limitu. Brak odczytu, błędna wartość lub brak jednostki daje **—**. Ujemna moc zachowuje znak i nie ma paska. Aura nie oblicza opłat ani nie steruje urządzeniami.

Ustaw długość okresu w pełnych minutach (1–1440, domyślnie 15). Okresy zaczynają się codziennie od północy w strefie HA (UTC, gdy jej brak). Przy przesunięciu, cyklach ciągłych przez północ lub zmianie czasu wybierz czujnik **Koniec okresu** z datą i godziną w formacie ISO 8601 z przesunięciem lub Z. Jeśli termin minął, brakuje go lub jest odleglejszy niż jeden okres, zobaczysz **—**. Zegar odświeża pozostały czas co 10 sekund, zaokrąglając go w górę do minut.

Opcjonalny przykład YAML. Pomiń nieużywane pola. Liczbowy `limit` (np. `10`) podaj w kW, a `warn_at` jako ułamek. Ustawienia konta mają pierwszeństwo przed YAML dla każdego pola. Wyczyść pole, aby przywrócić wartość domyślną. `peak: false` wyłącza kafelek również przy zapisanych ustawieniach.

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

## Koszty energii

**Liczniki dzienne (bez YAML).** W **Ustawienia → Energia → Liczniki dzienne** wybierasz czujniki do kafelków *Prąd dziś* i *Gaz dziś* na zakładce Energia: zużycie prądu dziś, jego koszt i opłatę stałą, zużycie gazu dziś (kWh albo m³), jego koszt, stawkę i opłatę stałą (np. z Octopus Energy). Działa bez panelu Energia w HA. Te same klucze w YAML `energy_page` (`el_today`, `el_cost`, `el_standing`, `gas_today_kwh`, `gas_today_m3`, `gas_cost`, `gas_rate`, `gas_standing`) nadal działają; wybór w Ustawieniach wygrywa na danym koncie HA.

Otwórz **Energia → Ustawienia kosztów energii**, aby wpisać stałą cenę za kWh, walutę i opcjonalne identyfikatory poboru z sieci, zużycia domu lub narastającego kosztu. Aura automatycznie odczytuje skonfigurowane źródła sieci w HA Energy. Zapisane statystyki kosztu HA oraz jawnie wskazane statystyki mają pierwszeństwo przed szacunkiem. Cenę dynamiczną, np. Octopus Agile, Aura pokazuje, gdy odczyt jest dostępny. Nie wycenia nią wcześniejszego zużycia.

Sekcja pokazuje odczyty za dziś i od początku miesiąca. Średnia dzieli koszt przez dni kalendarzowe łącznie z bieżącym dniem. Podsumowanie dotyczy kosztu poboru z sieci, bez rozliczania eksportu i osobno naliczanych opłat stałych. Szacunek ze stałej stawki zakłada jej obowiązywanie przez cały okres. Koszty urządzeń widnieją oddzielnie, gdy istnieje odpowiednia narastająca statystyka pieniężna. Brak odczytu lub niezgodne waluty pokazują kreskę.

## Jakość powietrza

Zakładka Pogoda sama znajduje stację jakości powietrza: GIOŚ, Airly, Nettigo Air Monitor, Sensor.Community, WAQI, AirVisual, OpenWeatherMap, InPost Air i inne. Przy kilku stacjach bierze tę z największą liczbą działających czujników. Indeks ogólny może być liczbą (AQI, CAQI) albo tekstem — polski albo europejski indeks, wielkość liter bez znaczenia.
