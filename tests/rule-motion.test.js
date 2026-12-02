import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseMotion} from '../motion.js';
test('no-Groq fallback varies the look using only scene words', () => {
  // the studio pack is the default graphic look when there is no director plan
  const opening = chooseMotion({text: 'ولو العصب في الصباع اتضرر، مبتتكرمش'}, 0, {}, []);
  assert.equal(opening.kind, 'studioType');
  const c = chooseMotion({text: 'صوابعك بتتكرمش بسرعة ولا بطيء؟'}, 2, {}, []);
  assert.equal(c.kind, 'studio'); assert.equal(c.labels.length, 2);
  const t = chooseMotion({text: 'الجلد بيمتص ميه، والطبقة بتنتفخ، والصباع بيتكرمش، وده طبيعي'}, 1, {}, []);
  assert.equal(t.kind, 'studio'); assert.ok(t.labels.length >= 3);
  assert.equal(chooseMotion({text: 'اشرب ماء كفاية.'}, 0, {}, []).kind, 'studioType');
  // labels are cut from the scene's own words, never invented
  for (const l of t.labels) assert.ok('الجلد بيمتص ميه، والطبقة بتنتفخ، والصباع بيتكرمش، وده طبيعي'.includes(l.split(' ')[0]));
});
