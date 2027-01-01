# Zmiany w Aurze bez YAML

[← Wróć do README](../../README.pl.md)

Zmiana nazw, przesuwanie i ukrywanie urządzeń, własne zakładki i tablet na ścianie.

Jeśli Aura źle rozpozna urządzenie, użyj **Dostosuj** w jego pokoju albo znajdź je w **Ustawienia → Urządzenia w Aura**. Możesz zmienić nazwę, kategorię i pokój albo ukryć urządzenie. Nic nie zmienia się w Home Assistancie. Zmiany zapisują się na Twoim koncie użytkownika HA i działają na wszystkich Twoich urządzeniach.

**Edycja strony.** Stuknij trybik na dowolnej stronie. Przeciągnij kafelek za uchwyt albo stuknij go, aby go przesunąć, ukryć lub zmienić na pasku na dole. Cofnij, Ponów i **Anuluj** działają, dopóki nie stukniesz **Zakończ**; wcześniej układ nie jest zapisywany. Rozmiar obrazu u góry to ustawienie tego urządzenia i działa od razu.

**Ukrywanie wielu kafelków naraz.** W **Dostosuj** stuknij **Zaznacz kilka**, zaznacz kafelki (albo po pierwszym stuknij **Cała sekcja**), a potem **Ukryj**. Jedno **Cofnij** przywraca wszystkie. Ukryte kafelki są wypisane nad swoją sekcją, więc możesz je znów pokazać.

Podczerwień i doświetlenie kamery nie są pokazywane jako światła pokoju. Aby pokazać taką lampkę, ustaw jej kategorię **Światło** w **Ustawienia → Urządzenia w Aura**.

**Znaczki na górze Domu.** W **Ustawienia → Dom i domownicy → Znaczki na górze Domu** pokażesz lub ukryjesz każdy znaczek (światła, temperatura, pobór mocy, osoby, kosze, baterie i inne) i zmienisz ich kolejność strzałkami. Niektóre widać tylko wtedy, gdy mają coś do pokazania. Alarm jest zawsze pierwszy i nie da się go ukryć. Wybór zapisuje się na Twoim koncie HA.

**Kolejność sekcji.** W trybie Dostosuj możesz niezależnie przesuwać i resetować sekcje na zakładkach Pokoje, Rolety, Multimedia, Klimat i Ochrona. Kolejność sekcji zapisuje się na Twoim koncie HA bez zmieniania Domu, kolejności pojedynczych kafelków ani YAML. Widoczność sekcji Ochrony pozostaje osobna dla każdego urządzenia.

**Przyciski przy kamerze.** **Ustawienia → Urządzenia → Kamery → Przyciski przy kamerze**: do 3 przycisków bramy, furtki albo garażu (`button`, `input_button`, `script`, `switch`, `lock`, `cover`) pod obrazem kamery i w jej oknie na żywo. Pierwsze stuknięcie tylko pyta, drugie wysyła polecenie.

**Czujnik na kafelku pokoju.** **Otwórz pokój → Dostosuj → Wskaźnik na kafelku pokoju**: wybierz jeden czujnik. Zwykły `sensor` (sól, CO₂, moc) stale pokazuje nazwę i wartość na kafelku pokoju. `binary_sensor` (zalanie, okno) pokazuje nazwę tylko wtedy, gdy jest włączony. Czujniki z tego pokoju są na górze listy.

**Grupy rolet.** Administrator łączy rolety w **Ustawienia → Urządzenia → Urządzenia w Aura → Utwórz grupę rolet** albo tym samym przyciskiem na zakładce Rolety w trybie **Dostosuj**. Wybierz nazwę, co najmniej 2 rolety i miejsce kafelka. To zwykła grupa w Home Assistant, więc działa też w automatyzacjach i głosem; usuniesz ją w Home Assistant. Stuknij kafelek dowolnej grupy, aby zobaczyć jej rolety, każdą z własnymi przyciskami.

**Przyciski wszystkich rolet.** Na zakładce Rolety **Dostosuj → Przyciski wszystkich rolet** ukrywa albo pokazuje „Otwórz wszystkie / 50% / Zamknij wszystkie”. Dla wszystkich ukryjesz je opcją `covers_bar: false`.

**Sprawdź przed ruchem bramy.** **Dostosuj → brama lub brama garażowa → Sprawdź przed ruchem bramy**: wybierz do 6 czujników, np. osobę albo auto widziane przez kamerę (`binary_sensor`, `input_boolean` albo `sensor`, który liczy). Gdy któryś coś wykryje albo nie ma odczytu, Aura pokaże, co to jest, razem z obrazem kamery, jeśli kamera ma przycisk tej bramy, i ruszy bramę dopiero po dwóch kolejnych stuknięciach. Zatrzymanie działa zawsze od razu. To tylko ostrzeżenie w Aurze: pilot, automatyzacja albo inna aplikacja ruszą bramę bez niego, a fotokomórek ono nie zastępuje.

**Ukrywanie zakładki.** Otwórz zakładkę, stuknij koło zębate, a potem **Ukryj tę zakładkę**. Przywrócisz ją w **Ustawienia → Menu i wygląd → Zakładki w menu**. Wybór zapisuje się na tym urządzeniu. Dom i Ustawienia zawsze zostają.

**Własne zakładki.** **Ustawienia → Menu i wygląd → Zakładki w menu → Dodaj zakładkę** tworzy pustą zakładkę z własną nazwą i ikoną (najwyżej 5, domyślnie żadnej). Otwórz ją, stuknij koło zębate i dodaj kafelki dowolnych encji przez **Dodaj kafelek**. Aura układa je według rodzaju i używa zwykłych kafelków: światła ze ściemniaczem, przełączniki, rolety i bramy z przyciskami, termostaty, multimedia, sceny i skrypty uruchamiane jednym stuknięciem, czujniki i kamery. Strzałki zmieniają kolejność, **Usuń** zabiera kafelek. Ikony: ikony Aury, około 110 ikon Home Assistanta z wyszukiwaniem, dowolna ikona MDI po nazwie (`mdi:flower-tulip`) albo własny obrazek z folderu `www` w HA (`/local/…`). Obrazek na górze: jeden z obrazków Aury, brak albo własny. Nazwa, ikona, obrazek i kafelki zapisują się na Twoim koncie HA w osobnej sekcji, więc przetrwają aktualizacje, nowe urządzenie i wyczyszczenie pamięci przeglądarki. Przycisk obok zakładki w Ustawieniach zmienia nazwę, ikonę, obrazek albo ją usuwa.

**Szybkie poziomy jasności:** otwórz **Dostosuj**, stuknij światło ze ściemnianiem i w sekcji **Szybkie poziomy jasności** dodaj dowolne poziomy od 1 do 100% (najwyżej 12, na przykład 1%, 3% i 10% dla nocnego światła). Pojawią się jako przyciski na kafelku światła i w jego okienku. Stuknięcie ustawia tę jasność, a zgaszone światło od razu zapala. Stuknij poziom w Dostosuj, aby go usunąć. Poziomy zapisują się na Twoim koncie HA. Światła, które umieją tylko się włączyć i wyłączyć, ich nie mają. `brightness_presets` w YAML ustawia domyślne poziomy.

**Przełącznik ścienny, który steruje światłem:** wybierz kategorię **Światło**. Gdy Aura nie wie, gdzie go pokazać, poprosi o wybór pokoju. Niedokończone urządzenia są na liście **Do sprawdzenia**. Sam wybór pokoju nie robi światła ze zwykłego przełącznika.

**Czym sterują przyciski świateł:** „Zgaś wszystkie” i przycisk świateł w pokoju sterują tylko światłami. Przycisk pokoju obejmuje tylko światła z tego pokoju. Światła z kafelkiem ukrytym na stronie pokoju nie są liczone, ale „Zgaś wszystkie” gasi także je.
1. Nigdy nie obejmują encji z `exclude_lights`, ukrytych urządzeń ani kategorii **Inne**. Kategoria **Wentylator** nie jest światłem.
2. Obejmują urządzenia ustawione jako **Światło**, gdy są już w pokoju.
3. Przy własnych `rooms` obejmują `lights` z pokoju, oprócz pozycji z `type: fan`. Opcja `light_switches` nie dodaje urządzeń do pokoju.
4. W trybie automatycznym obejmują encje `light.*` i przełączniki z `light_switches`, jeśli mają obszar, oraz przełączniki rozpoznane po nazwie. Gniazdka (`device_class: outlet`) i nazwy wskazujące inne urządzenie, np. czajnik, grzejnik lub wentylator, nie są rozpoznawane automatycznie. Filtr nazw nie jest doskonały, więc sprawdź światła w każdym pokoju. Jeśli coś nie jest światłem, wybierz kategorię **Inne**.

**Tablet na ścianie:** na niskim, szerokim ekranie górna część Domu zmniejsza się, żeby karty „Teraz” się zmieściły, jeśli jest na to miejsce. W **Ustawienia → Menu i wygląd → Menu i ekran Domu** wybierz dla niej **Dopasuj do ekranu**, **Duża**, **Mała** albo **Ukryta**. Po ukryciu nadal pokazuje się przy zdarzeniu lub alarmie. Możesz też zmienić wielkość wszystkiego od 80% do 120%. W **Karty na Domu** wybierzesz karty „Teraz” i ich kolejność. Każde urządzenie ma własne ustawienia.

Najbliższy odbiór odpadów na Domu włączysz w **Ustawienia → Karty na Domu → Kosze** lub dodając `bins` do listy `overview` w YAML.

**Reset tego ekranu:** otwórz **Ustawienia → Ten ekran → Przywróć domyślne** i stuknij przycisk dwa razy. Reset obejmuje tylko ustawienia tego ekranu: motyw, język, menu, animacje, zakładki, górną część Domu, wielkość i karty na Domu. Jeśli nie możesz otworzyć Ustawień, dopisz `#reset` na końcu adresu pulpitu.

## Wirtualne urządzenia

Od wersji Home Assistant 2025.12 administrator może w trybie automatycznym wybrać **Ustawienia → Urządzenia w Aura → Dodaj wirtualne urządzenie**. Wybierz pokój i ikonę, dodaj wiersze z encjami i opcjonalnie ustaw główny stan. Na przykład w jednym kafelku szklarni można pokazać temperaturę i wilgotność. Użyj **Dostosuj**, aby zmienić własny widok. Automatycznie wykryte kafelki pozostają domyślnie widoczne. Aura zachowuje odwołania do brakujących encji i pokojów, aby można było później poprawić konfigurację.

Definicje są wspólne dla użytkowników tego samego pulpitu. Administratorzy mogą je edytować, usuwać i zapisywać w kopii w sekcji **Urządzenia w Aura**. Osobista kopia ustawień Aury obejmuje indywidualne zmiany z trybu **Dostosuj**. Zapis wspólnych ustawień wymaga połączenia z Home Assistantem. Jeśli Aura wykryje zmianę innego administratora, zachowa Twój szkic do sprawdzenia przed ponownym zapisem. Wspólny magazyn Home Assistanta nie zapewnia atomowej ochrony przed konfliktami.

## Obrazki zakładek

Kołem zębatym obok tytułu zakładki wybierz **Duży**, **Mały** lub **Ukryty**. Wybór zapisuje się na tym ekranie osobno dla każdej zakładki. **Ochrona → Dostosuj** ma osobną opcję ilustracji. Brak odczytu w Ochronie jest oznaczony jako niepełne dane. Piktogram pokoju dobierany jest według nazwy.
