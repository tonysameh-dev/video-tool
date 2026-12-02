import test from 'node:test';
import assert from 'node:assert/strict';
import {createVisualPlan, timelineEntries} from '../visual-plan.js';
import {buildSceneMeta} from '../story-utils.js';

test('timeline copies only explicit years and keeps source order',()=>{
 const text='في عام 2024 تجربة ثانية، في عام 2021 بداية الفكرة، ثم انطلاقة.';
 assert.deepEqual(timelineEntries(text),[{date:'2024',label:'تجربة ثانية'},{date:'2021',label:'بداية الفكرة'},{date:'',label:'انطلاقة'}]);
 const p=createVisualPlan([{text}],{mode:'mixed'})[0];
 assert.equal(p.type,'timeline');assert.deepEqual(p.dates,['2024','2021','']);
});
test('Arabic and Persian digit years work, measurements do not force timeline',()=>{
 assert.equal(timelineEntries('عام ٢٠٢١ بداية، سنة ۲۰۲۲ تجربة')[1].date,'۲۰۲۲');
 assert.notEqual(createVisualPlan([{text:'الطول 2000 متر، الوزن 3000 جرام'}],{mode:'mixed'})[0].type,'timeline');
});
test('timeline has two to four stations and does not fabricate missing dates',()=>{
 for(const count of [2,3,4]){
  const text=Array.from({length:count},(_,i)=>'حدث '+i).join('، ');
  const p=createVisualPlan([{text}],{mode:'timeline'})[0];
  assert.equal(p.type,'timeline');assert.equal(p.labels.length,count);assert.ok(p.dates.every(d=>d===''));
 }
 assert.equal(createVisualPlan([{text:'حدث منفرد'}],{mode:'timeline'})[0].type,'classic');
 assert.equal(createVisualPlan([{text:'أ، ب، ج، د، هـ'}],{mode:'timeline'})[0].labels.length,4);
});
test('manual timeline dates preserve blank positions and use reviewed text only',()=>{
 const text='في عام 2021 حدث، في عام 2022 حدث آخر';
 const override={index:0,sourceText:text,type:'timeline',labels:['قبل','أثناء','بعد'],dates:['البداية','','النهاية']};
 const p=createVisualPlan([{text}],{mode:'mixed',overrides:[override]})[0];
 assert.deepEqual(p.dates,['البداية','','النهاية']);assert.deepEqual(p.labels,['قبل','أثناء','بعد']);
 assert.deepEqual(createVisualPlan([{text}],{mode:'timeline',overrides:[{...override,dates:undefined}]})[0].dates,['','','']);
 assert.notDeepEqual(createVisualPlan([{text:text+' جديد'}],{mode:'timeline',overrides:[override]})[0].labels,override.labels);
});
test('timeline bounds data and never changes original narration or art metadata',()=>{
 const scene={text:'تجربة أولى، تجربة ثانية',art:'brain,heart',title:'تجربة'};
 const visual=createVisualPlan([scene],{mode:'timeline',overrides:[{index:0,sourceText:scene.text,type:'timeline',labels:['عنوان'.repeat(30),'نهاية'],dates:['<b>'+ 'س'.repeat(100),'']} ]});
 assert.ok(visual[0].labels[0].length<=80);assert.ok(visual[0].dates[0].length<=24);assert.ok(!/[<>]/.test(visual[0].dates[0]));
 const meta=buildSceneMeta([scene],[{start:0,end:8}],['uploads/sample.png'],visual)[0];
 assert.equal(meta.visual.sourceText,scene.text);assert.equal(scene.text,'تجربة أولى، تجربة ثانية');assert.equal(meta.art,'brain,heart');assert.equal(meta.image,'uploads/sample.png');
 assert.equal(createVisualPlan([scene],{mode:'classic',overrides:[{index:0,sourceText:scene.text,type:'timeline'}]})[0].type,'classic');
});
