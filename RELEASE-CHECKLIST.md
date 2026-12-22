# Procedura wydawania Aura Domu

1. Sprawdź najnowsze stabilne wydanie na GitHub i odśwież lokalne `origin/main` oraz tagi. Zapisz hashe publicznej bazy, kandydata i linii rozwojowej. Przed integracją zabezpiecz istniejące końcówki.
2. Przejrzyj każdy commit między wspólną bazą i ostatnim publicznym tagiem. Zapisz, gdzie znajduje się odpowiednik każdej zmiany, i uruchom test zachowania w obu liniach. Każdą publiczną poprawkę dopisz z odpowiadającym jej testem do `scripts/release-regressions.json`. Przy zmianie istniejącego kontraktu zapisz decyzję o kompatybilności. Scal historię publicznego tagu po sprawdzeniu treści wszystkich zmian. Zachowaj osobne zmiany rozwojowe. Kolejne gałęzie wydań wyprowadzaj z aktualnej wspólnej historii, a hotfixy przenoś od razu i weryfikuj w obu liniach.
3. Ustaw wersję w nagłówku i bannerze źródła, README PL/EN, demo i pierwszym wpisie changelogu. Uruchom `node scripts/build.mjs` i zapisz wynik jako część tego samego commita. Sprawdź nazwę zasobu w `hacs.json` i zakres plików wydania.
4. Z czystego kandydata uruchom automatyczną kontrolę na Node 22 lub nowszym, z czystą kopią rozwojową obok. Aktualizuj listę testów obowiązkowych z każdym hotfixem. Lista wymaga przeglądu semantycznego, ponieważ sukces testów nie dowodzi funkcji bez pokrycia.
   
   ```sh
   node scripts/check-release.mjs 0.18.1 v0.17.10 --candidate-only
   ```
   
   Opcja `--candidate-only` służy wyłącznie do pierwszego wydania przed utworzeniem NEXT. Po publikacji odgałęź `0.19.0-dev` z dokładnego commita tagu 0.18.1 i używaj trybu pary `VERSION vLAST_PUBLIC DEV_WORKTREE DEV_VERSION`. Każdy publiczny hotfix integruj równolegle w NEXT z tym samym testem. W kopii bez zdalnego origin GitHub można wskazać zweryfikowaną referencję publiczną w zmiennej `AURA_PUBLIC_REF`.

   Kontrola zatrzymuje wydanie przy rozbieżnej wersji, braku publicznej historii, niezgodnym buildzie, brakujących obowiązkowych tłumaczeniach lub testach i awarii zestawu testów w którejkolwiek kopii.
5. Na testowym HA sprawdź czystą instalację oraz aktualizację z ostatniego publicznego pliku. Na tej samej przeglądarce potwierdź wygląd i zachowanie zmienionych funkcji, zapisane ustawienia urządzenia i YAML. Dołącz wynik testu przeglądarkowego, hash finalnego pliku i hash commita. Odróżnij wyniki z demo, mocków i prawdziwego HA.
6. Dopiero po zatwierdzeniu publikacji sprawdź ponownie zdalny HEAD, utwórz tag wskazujący na przetestowany commit i dodaj przetestowany `dist/aura-domu.js` oraz wszystkie pliki `dist/img/header-*.webp` jako osobne, płaskie załączniki do wydania z opisem PL/EN. Sprawdź listę załączników i porównaj sumy kontrolne z buildem. Potwierdź status stabilnego wydania, walidację GitHub Actions i widoczność aktualizacji w testowym Marketplace/HACS. Na testowym HA otwórz zakładkę z ilustracją po instalacji, a następnie sprawdź instalację ręczną z samym plikiem modułu.
   Dołącz również `dist/languages.json` i pliki `dist/i18n/language-*.json` jako płaskie załączniki tego samego wydania.
   Dołącz też wszystkie pliki `dist/fonts/font-*` (czcionka Inter Tight i jej licencja OFL).
