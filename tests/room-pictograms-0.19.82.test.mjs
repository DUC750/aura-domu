import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

test('0.19.82: piktogramy pokoi rozpoznają nazwy we wszystkich językach (Büro, Keller, Dachgeschoss, Ankleide + Spiżarnia, Warsztat, Sauna)', () => {
  const {run} = loadCard();
  const artFor = name => run(`roomTileArt(${JSON.stringify(name)}, 'rooms')`);
  const svgFor = key => run(`drawing(${JSON.stringify(key)}, true)`);

  const cases = [
    ['office', ['Büro', 'Büro EG', 'Office', 'Biuro', 'Kantoor', 'Ufficio', 'Bureau', 'Офис', 'Γραφείο', 'ห้องทำงาน']],
    ['stairs', ['Keller', 'Kellerraum', 'Basement', 'Cellar', 'Piwnica', 'Kelder', 'Sótano', 'Подвал', 'Υπόγειο', 'ห้องใต้ดิน']],
    ['attic', ['Dachgeschoss', 'Dachboden', 'Attic', 'Loft', 'Poddasze', 'Strych', 'Zolder', 'Grenier', 'Чердак', 'Σοφίτα', 'ห้องใต้หลังคา']],
    ['dressing', ['Ankleide', 'Ankleidezimmer', 'Dressing room', 'Wardrobe', 'Garderoba', 'Kleedkamer', 'Vestidor', 'Cabina armadio', 'Šatna', 'Гардероб', 'ห้องแต่งตัว']],
    ['pantry', ['Speisekammer', 'Vorratskammer', 'Pantry', 'Spiżarnia', 'Voorraadkast', 'Despensa', 'Skafferi', 'Кладовая', 'Κελάρι', 'ห้องเก็บของ']],
    ['workshop', ['Werkstatt', 'Bastelzimmer', 'Workshop', 'Warsztat', 'Pracownia', 'Werkplaats', 'Atelier', 'Dílna', 'Мастерская', 'Εργαστήριο', 'ห้องช่าง']],
    ['sauna', ['Sauna', 'Wellness', 'Spa', 'Łaźnia parowa', 'Сауна', 'Σάουνα', 'ห้องซาวน่า']],
  ];

  for (const [expected, names] of cases) {
    for (const name of names) {
      assert.equal(artFor(name), expected, `${name} -> ${expected}`);
    }
    const svg = svgFor(expected);
    assert.match(svg, /class="tile-art"/, `${expected} SVG`);
    assert.match(svg, /class="drawing"/, `${expected} drawing`);
  }
});
