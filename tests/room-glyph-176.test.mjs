import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('#176: roomIcon and roomTileArt agree across German, Polish, English and other supported languages', () => {
  const {run} = loadCard();
  const resolve = name => {
    const glyph = run(`roomIcon(${JSON.stringify(name)})`);
    const art = run(`roomTileArt(${JSON.stringify(name)}, ${JSON.stringify(glyph)})`);
    return [glyph, art];
  };

  const cases = [
    // Issue #176 German rooms & controls
    ['Wohnzimmer', 'sofa', 'sofa'],
    ['Küche', 'kitchen', 'kitchen'],
    ['Esszimmer', 'kitchen', 'dining'],
    ['Schlafzimmer', 'bed', 'bed'],
    ['Kinderzimmer', 'bed', 'kids'],
    ['Badezimmer', 'bath', 'bath'],
    ['Gäste WC', 'bath', 'wc'],
    ['Gäste-WC', 'bath', 'wc'],
    ['Gästetoilette', 'bath', 'wc'],
    ['Waschküche', 'wash', 'wash'],
    ['Hauswirtschaftsraum', 'wash', 'wash'],
    ['Flur', 'door', 'entry'],
    ['Diele', 'door', 'entry'],
    ['Windfang', 'door', 'entry'],
    ['Vorraum', 'door', 'entry'],
    ['Haustür', 'door', 'front'],
    ['Eingangstür', 'door', 'front'],
    ['Garten', 'tree', 'yard'],
    ['Außenbereich', 'tree', 'yard'],
    ['Terrasse', 'tree', 'balcony'],
    ['Balkon', 'tree', 'balcony'],
    ['Stellplatz', 'home', 'garage'],
    ['Carport', 'home', 'garage'],
    ['Arbeitszimmer', 'rooms', 'office'],
    ['Büro', 'rooms', 'office'],
    ['Keller', 'rooms', 'stairs'],
    ['Ankleide', 'rooms', 'dressing'],
    ['Abstellraum', 'rooms', 'rooms'],
    ['Tabby', 'rooms', 'rooms'],

    // Polish & English controls and previously mismatched roomTileArt entries
    ['Salon', 'sofa', 'sofa'],
    ['Kuchnia', 'kitchen', 'kitchen'],
    ['Jadalnia', 'kitchen', 'dining'],
    ['Sypialnia', 'bed', 'bed'],
    ['Dziecko', 'bed', 'kids'],
    ['Bawialnia', 'bed', 'kids'],
    ['Łazienka', 'bath', 'bath'],
    ['Toaleta', 'bath', 'wc'],
    ['Pralnia', 'wash', 'wash'],
    ['Przedpokój', 'door', 'entry'],
    ['Wejście', 'door', 'front'],
    ['Drzwi wejściowe', 'door', 'front'],
    ['Ogród', 'tree', 'yard'],
    ['Taras', 'tree', 'balcony'],
    ['Garaż', 'home', 'garage'],
    ['Biuro', 'rooms', 'office'],
    ['Living Room', 'sofa', 'sofa'],
    ['Kitchen', 'kitchen', 'kitchen'],
    ['Dining Room', 'kitchen', 'dining'],
    ['Bedroom', 'bed', 'bed'],
    ['Nursery', 'bed', 'kids'],
    ['Playroom', 'bed', 'kids'],
    ['Bathroom', 'bath', 'bath'],
    ['Toilet', 'bath', 'wc'],
    ['Utility', 'wash', 'wash'],
    ['Hall', 'door', 'entry'],
    ['Entry', 'door', 'entry'],
    ['Front door', 'door', 'front'],
    ['Garden', 'tree', 'yard'],
    ['Backyard', 'tree', 'yard'],
    ['Outside', 'tree', 'yard'],
    ['Balcony', 'tree', 'balcony'],
    ['Terrace', 'tree', 'balcony'],
    ['Patio', 'tree', 'balcony'],
    ['Loggia', 'tree', 'balcony'],
    ['Garage', 'home', 'garage'],

    // Other supported languages (nl, fr, es, it, pt, ro, cs, sk, da, sv, hu, el, ru, th)
    ['Woonkamer', 'sofa', 'sofa'],
    ['Keuken', 'kitchen', 'kitchen'],
    ['Eetkamer', 'kitchen', 'dining'],
    ['Slaapkamer', 'bed', 'bed'],
    ['Badkamer', 'bath', 'bath'],
    ['Tuin', 'tree', 'yard'],
    ['Séjour', 'sofa', 'sofa'],
    ['Cuisine', 'kitchen', 'kitchen'],
    ['Chambre', 'bed', 'bed'],
    ['Salle de bain', 'bath', 'bath'],
    ['Buanderie', 'wash', 'wash'],
    ['Entrée', 'door', 'entry'],
    ['Jardin', 'tree', 'yard'],
    ['Salón', 'sofa', 'sofa'],
    ['Cocina', 'kitchen', 'kitchen'],
    ['Dormitorio', 'bed', 'bed'],
    ['Baño', 'bath', 'bath'],
    ['Lavadero', 'wash', 'wash'],
    ['Pasillo', 'door', 'entry'],
    ['Soggiorno', 'sofa', 'sofa'],
    ['Cucina', 'kitchen', 'kitchen'],
    ['Bagno', 'bath', 'bath'],
    ['Ingresso', 'door', 'entry'],
    ['Giardino', 'tree', 'yard'],
    ['Cozinha', 'kitchen', 'kitchen'],
    ['Quarto', 'bed', 'bed'],
    ['Banheiro', 'bath', 'bath'],
    ['Garagem', 'home', 'garage'],
    ['Bucătărie', 'kitchen', 'kitchen'],
    ['Dormitor', 'bed', 'bed'],
    ['Baie', 'bath', 'bath'],
    ['Spălătorie', 'wash', 'wash'],
    ['Hol', 'door', 'entry'],
    ['Grădină', 'tree', 'yard'],
    ['Obývák', 'sofa', 'sofa'],
    ['Kuchyň', 'kitchen', 'kitchen'],
    ['Ložnice', 'bed', 'bed'],
    ['Koupelna', 'bath', 'bath'],
    ['Prádelna', 'wash', 'wash'],
    ['Předsíň', 'door', 'entry'],
    ['Zahrada', 'tree', 'yard'],
    ['Spálňa', 'bed', 'bed'],
    ['Kúpeľňa', 'bath', 'bath'],
    ['Chodba', 'door', 'entry'],
    ['Záhrada', 'tree', 'yard'],
    ['Køkken', 'kitchen', 'kitchen'],
    ['Børneværelse', 'bed', 'kids'],
    ['Soveværelse', 'bed', 'bed'],
    ['Badeværelse', 'bath', 'bath'],
    ['Bryggers', 'wash', 'wash'],
    ['Vardagsrum', 'sofa', 'sofa'],
    ['Kök', 'kitchen', 'kitchen'],
    ['Sovrum', 'bed', 'bed'],
    ['Badrum', 'bath', 'bath'],
    ['Tvättstuga', 'wash', 'wash'],
    ['Trädgård', 'tree', 'yard'],
    ['Nappali', 'sofa', 'sofa'],
    ['Konyha', 'kitchen', 'kitchen'],
    ['Hálószoba', 'bed', 'bed'],
    ['Fürdőszoba', 'bath', 'bath'],
    ['Előszoba', 'door', 'entry'],
    ['Kert', 'tree', 'yard'],
    ['Garázs', 'home', 'garage'],
    ['Σαλόνι', 'sofa', 'sofa'],
    ['Κουζίνα', 'kitchen', 'kitchen'],
    ['Υπνοδωμάτιο', 'bed', 'bed'],
    ['Μπάνιο', 'bath', 'bath'],
    ['Πλυσταριό', 'wash', 'wash'],
    ['Διάδρομος', 'door', 'entry'],
    ['Κήπος', 'tree', 'yard'],
    ['Γκαράζ', 'home', 'garage'],
    ['Гостиная', 'sofa', 'sofa'],
    ['Кухня', 'kitchen', 'kitchen'],
    ['Спальня', 'bed', 'bed'],
    ['Ванная', 'bath', 'bath'],
    ['Прачечная', 'wash', 'wash'],
    ['Прихожая', 'door', 'entry'],
    ['Сад', 'tree', 'yard'],
    ['Гараж', 'home', 'garage'],
    ['ห้องนั่งเล่น', 'sofa', 'sofa'],
    ['ห้องครัว', 'kitchen', 'kitchen'],
    ['ห้องนอน', 'bed', 'bed'],
    ['ห้องน้ำ', 'bath', 'bath'],
    ['ห้องซักรีด', 'wash', 'wash'],
    ['สวน', 'tree', 'yard'],
    ['โรงรถ', 'home', 'garage'],

    // Compound & false-positive guards
    ['Bijkeuken', 'wash', 'wash'],
    ['Mosókonyha', 'wash', 'wash'],
    ['Sala da pranzo', 'kitchen', 'dining'],
    ['Sala de jantar', 'kitchen', 'dining'],
    ['Sala de estar', 'sofa', 'sofa'],
    ['Sala gier', 'rooms', 'rooms'],
    ['Forstue', 'door', 'entry'],
    ['Spisestue', 'kitchen', 'dining'],
    ['Stue', 'sofa', 'sofa'],
    ['Outdoor', 'tree', 'yard'],
    ['Haven', 'rooms', 'rooms'],
    ['Camera', 'rooms', 'rooms'],
    ['Camera da letto', 'bed', 'bed'],
    ['Barn', 'rooms', 'rooms'],
    ['Barnrum', 'bed', 'kids'],
    ['Badminton', 'rooms', 'rooms'],
    ['Umgekehrt', 'rooms', 'rooms'],
    ['Media Centre', 'rooms', 'rooms'],
    ['Pracovna', 'rooms', 'rooms'],
    ['Práčovňa', 'rooms', 'rooms'],
  ];

  for (const [name, expectedGlyph, expectedArt] of cases) {
    assert.deepEqual(resolve(name), [expectedGlyph, expectedArt], `mismatch for ${name}`);
  }
});

test('#176: rendered German room tiles use the expected glyph and matching room artwork', () => {
  const {run} = loadCard();
  const hass = makeHass({
    language: 'de',
    areas: [
      {id: 'wohnzimmer', name: 'Wohnzimmer'},
      {id: 'balkon', name: 'Balkon'},
      {id: 'stellplatz', name: 'Stellplatz'},
    ],
    entities: [
      {id: 'light.wohnzimmer', name: 'Decke', state: 'on', area: 'wohnzimmer'},
      {id: 'sensor.balkon_temp', name: 'Temperatur', state: '18.5', attrs: {device_class: 'temperature', unit_of_measurement: '°C'}, area: 'balkon'},
      {id: 'light.stellplatz', name: 'Licht', state: 'off', area: 'stellplatz'},
    ],
  });
  const card = cardWith(hass, {});
  const rooms = card.getModel().rooms;

  const wohnHtml = card.roomTile(rooms.find(r => r.id === 'wohnzimmer'));
  assert.ok(wohnHtml.includes(run('glyphs.sofa')));
  assert.ok(wohnHtml.includes(run('roomArt.sofa[0]')));

  const balkonHtml = card.roomTile(rooms.find(r => r.id === 'balkon'));
  assert.ok(balkonHtml.includes(run('glyphs.tree')));
  assert.ok(balkonHtml.includes(run('roomArt.balcony[0]')));

  const stellplatzHtml = card.roomTile(rooms.find(r => r.id === 'stellplatz'));
  assert.ok(stellplatzHtml.includes(run('glyphs.home')));
  assert.ok(stellplatzHtml.includes(run('roomArt.garage[0]')));
});
