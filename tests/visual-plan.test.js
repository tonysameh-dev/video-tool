import test from 'node:test';
import assert from 'node:assert/strict';
import {createVisualPlan, phraseLabels} from '../visual-plan.js';
import {splitScenes, buildSceneMeta} from '../story-utils.js';

test('legacy metadata remains unchanged without a visual plan', () => {
 const scenes=splitScenes('# عنوان\n[رسمة: ساعة]\nالوقت مهم.');
 const out=buildSceneMeta(scenes,[{start:0,end:4}],['uploads/a.png']);
 assert.equal(out[0].art,'clock'); assert.equal(out[0].image,'uploads/a.png');
 assert.equal(Object.hasOwn(out[0],'visual'),false);
});
test('default and explicit classic preserve the original renderer',()=>{
 const s=splitScenes('أولا اختار الفكرة، ثم رتب الخطة، وبعدين نفذ.');
 assert.ok(createVisualPlan(s).every(p=>p.type==='classic'));
 assert.ok(createVisualPlan(s,{mode:'classic',overrides:[{index:0,sourceText:s[0].text,type:'process',labels:['أ','ب']}]}).every(p=>p.type==='classic'));
});
test('mixed suggests only when there are multiple source phrases',()=>{
 const scenes=splitScenes('أولا اختار الفكرة، ثم رتب الخطة، وبعدين نفذ.');
 assert.equal(createVisualPlan(scenes,{mode:'mixed'})[0].type,'process');
 assert.equal(createVisualPlan([{text:'عنوان واحد'}],{mode:'diagram'})[0].type,'classic');
 assert.equal(createVisualPlan([{text:'معلومة واحدة'}],{mode:'mixed'})[0].type,'classic');
});
test('manual review choices require exact source match',()=>{
 const s=[{text:'النص الأول، النص الثاني',art:'clock,heart'}];
 const a=createVisualPlan(s,{mode:'mixed',overrides:[{index:0,sourceText:s[0].text,type:'compare',labels:['اختيار أ','اختيار ب']} ]})[0];
 assert.equal(a.type,'compare'); assert.deepEqual(a.labels,['اختيار أ','اختيار ب']);assert.deepEqual(a.arts,['clock','heart']);
 const b=createVisualPlan(s,{mode:'mixed',overrides:[{index:0,sourceText:'قديم',type:'cause',labels:['لا','نعم']} ]})[0];
 assert.equal(b.type,'diagram');assert.notDeepEqual(b.labels,['لا','نعم']);
});
test('invalid mode, type, HTML and empty labels are bounded',()=>{
 const s=[{text:'خطوة أولى، خطوة ثانية'}];
 assert.equal(createVisualPlan(s,{mode:'unexpected'})[0].type,'classic');
 const v=createVisualPlan(s,{mode:'process',overrides:[{index:0,sourceText:s[0].text,type:'nonsense',labels:['<img>','نص'.repeat(100)]}]})[0];
 assert.equal(v.type,'process');assert.ok(v.labels.every(l=>l.length<=80 && !/[<>]/.test(l)));
 assert.deepEqual(phraseLabels('بداية، ثم نهاية.'),['بداية','نهاية']);
});
test('visual metadata attaches without removing old art, chapter or image',()=>{
 const s=splitScenes('## القسم\n# العنوان\n[رسمة: مخ + قلب]\nالعقل يفكر، والقلب ينبض.');
 const p=createVisualPlan(s,{mode:'diagram'});
 const m=buildSceneMeta(s,[{start:0,end:5}],['uploads/pic.png'],p)[0];
 assert.equal(m.art,'brain,heart');assert.equal(m.chap.name,'القسم');assert.equal(m.image,'uploads/pic.png');assert.equal(m.visual.type,'diagram');
});
