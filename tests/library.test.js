import test from 'node:test';
import assert from 'node:assert/strict';
import {matchAsset, guardAsset, LIBRARY} from '../library.js';
import {validateScenePlan, attachAssets, chooseAsset} from '../director.js';
import {wordTimings} from '../story-utils.js';
import fs from 'node:fs';

const knuckle = {text: 'الصوت بيجي من فقاعات غاز في سائل المفصل.'};
const other = {text: 'اشرب ماء كفاية كل يوم.'};
test('image file exists', () => { assert.ok(fs.existsSync(new URL('../public/' + LIBRARY['finger-joint'].file, import.meta.url))); });
test('regex fallback is narrow', () => {
  assert.equal(matchAsset(knuckle.text).key, 'finger-joint');
  assert.equal(matchAsset('الدراسات ماوجدتش علاقة بين طقطقة الصوابع والتهاب المفاصل').key, 'finger-joint');
  assert.equal(matchAsset(other.text), null);
  assert.equal(matchAsset('مفاصل الركبة بتوجعك بعد الجري'), null);
});
test('director asset is guarded by the scene text', () => {
  assert.equal(guardAsset('finger-joint', other.text), false);
  assert.equal(guardAsset('nope', knuckle.text), false);
  const base = {type: 'classic', labels: [], arts: [], triggers: [], emphasis: [], keyword: ''};
  assert.equal(validateScenePlan({...base, asset: 'finger-joint', asset_trigger: 'فقاعات'}, knuckle).asset, 'finger-joint');
  assert.equal(validateScenePlan({...base, asset: 'finger-joint', asset_trigger: 'ماء'}, other).asset, '');
  assert.equal(validateScenePlan({...base, asset: 'made-up'}, knuckle).asset, '');
});
test('asset appears at the spoken trigger word; reviewer override wins', () => {
  const dur = 6, words = wordTimings(knuckle.text, [], dur - 0.6);
  const meta = attachAssets([{}], [knuckle], [{asset: 'finger-joint', assetTrigger: 'فقاعات'}], [], [words], [{start: 0, end: dur}]);
  const w = words.find((x) => x.text.includes('فقاعات'));
  assert.ok(Math.abs(meta[0].asset.beat - (w.start - 0.15)) < 0.02);
  assert.equal(meta[0].asset.note, 'رسم توضيحي');
  assert.equal(chooseAsset(knuckle, 0, [{asset: 'finger-joint'}], [{index: 0, sourceText: knuckle.text, asset: ''}]), null);
  assert.equal(chooseAsset(other, 0, [], []), null);
  assert.equal(attachAssets([{}], [other], [], [], [[]], [{start: 0, end: 5}])[0].asset, undefined);
});
