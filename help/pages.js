// Menu, pictures and short texts of the help pages. The long texts live in docs/*.md and docs/pl/*.md.
export const PAGES = {
  gallery: {en: 'Screenshots', pl: 'Zrzuty ekranu'},
  features: {en: 'Tabs', pl: 'Zakładki'},
  customise: {en: 'Without YAML', pl: 'Bez YAML'},
  'full-screen': {en: 'Full screen', pl: 'Pełny ekran'},
  installation: {en: 'Installation', pl: 'Instalacja'},
  configuration: {en: 'All options', pl: 'Wszystkie opcje'},
};
export const TEXT = {
  en: {menu: 'Help pages', title: 'See Aura domu', intro: 'Tap a picture to make it bigger. All pictures show the demo home.', new: 'New', tabs: 'Tabs', zoom: 'Enlarge', close: 'Close', error: 'This page could not be loaded. Read it on'},
  pl: {menu: 'Strony pomocy', title: 'Zobacz Aurę domu', intro: 'Stuknij obrazek, aby go powiększyć. Wszystkie pokazują dom z demo.', new: 'Nowości', tabs: 'Zakładki', zoom: 'Powiększ', close: 'Zamknij', error: 'Nie udało się wczytać tej strony. Przeczytaj ją na'},
};
// [file in docs/screenshots, English name, Polish name, English note, Polish note]; {lang} = en or pl
export const NEW = [
  ['new/history-{lang}', 'History and statistics', 'Historia i statystyki', 'Charts for 24 hours, 7 or 30 days', 'Wykresy z 24 godzin, 7 lub 30 dni'],
  ['new/server-{lang}', 'Server', 'Serwer', 'Processor, memory, storage and temperatures', 'Procesor, pamięć, dyski i temperatury'],
  ['new/lights-{lang}', 'All lights in one window', 'Wszystkie światła w jednym oknie', 'With a search field', 'Z wyszukiwarką'],
  ['new/cameras-{lang}', 'One tile for several cameras', 'Jeden kafelek z kilkoma kamerami', 'Change the camera with the arrows', 'Kamerę zmieniasz strzałkami'],
  ['new/tile-width-{lang}', 'Tile width', 'Szerokość kafelków', 'From 1 to 4 columns', 'Od 1 do 4 kolumn'],
  ['new/kids-{lang}', 'Kids and stars (beta)', 'Dzieci i gwiazdki (beta)', 'Tasks and rewards for children', 'Zadania i nagrody dla dzieci'],
];
export const SHOTS = [
  ['home', 'Home', 'Dom', 'The whole home on one screen', 'Cały dom na jednym ekranie'],
  ['home-dark', 'Home, dark theme', 'Dom, ciemny motyw', 'Changes by itself at sunset, if you like', 'Może włączać się sam po zachodzie słońca'],
  ['rooms', 'Rooms', 'Pokoje', 'Grouped by floor', 'Podzielone na piętra'],
  ['room', 'One room', 'Jeden pokój', 'Lights, climate, media and devices', 'Światła, klimat, multimedia i urządzenia'],
  ['climate', 'Home comfort', 'Domowy komfort', 'Temperature and humidity of every room', 'Temperatura i wilgotność w każdym pokoju'],
  ['heating', 'Heating', 'Ogrzewanie', 'Boiler, radiators and floor heating', 'Piec, grzejniki i podłogówka'],
  ['blinds', 'Blinds', 'Rolety', 'Every blind in its real position', 'Każda roleta w prawdziwej pozycji'],
  ['media', 'Media', 'Multimedia', 'Speakers, TVs and music', 'Głośniki, telewizory i muzyka'],
  ['weather', 'Weather', 'Pogoda', 'A drawn scene, hours and days', 'Rysowana scena, godziny i dni'],
  ['weather-dark', 'Weather, dark theme', 'Pogoda, ciemny motyw', 'The same tab in the evening', 'Ta sama zakładka wieczorem'],
  ['calendar', 'Calendar', 'Kalendarz', 'Events from your calendars', 'Wydarzenia z Twoich kalendarzy'],
  ['energy', 'Energy', 'Energia', 'Solar, battery, grid and car', 'Panele, magazyn, sieć i samochód'],
  ['security', 'Security', 'Ochrona', 'Alarm, cameras, locks and gates', 'Alarm, kamery, zamki i bramy'],
  ['persons', 'People', 'Osoby', 'Who is home, phones and pets', 'Kto jest w domu, telefony i zwierzęta'],
  ['bins', 'Bins', 'Kosze', 'What goes out next and when', 'Co i kiedy wystawić'],
  ['f1', 'Formula 1', 'Formuła 1', 'Countdown, schedule and standings', 'Odliczanie, plan i klasyfikacje'],
  ['football', 'Football', 'Piłka nożna', 'Matches, live scores and the table', 'Mecze, wyniki na żywo i tabela'],
  ['settings', 'Settings', 'Ustawienia', 'Every option in one place', 'Wszystkie opcje w jednym miejscu'],
  ['mobile', 'Phone', 'Telefon', 'The same home in your pocket', 'Ten sam dom w kieszeni'],
];
