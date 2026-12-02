import {splitScenes, buildSceneMeta, wordTimings} from '../story-utils.js';
import {createVisualPlan} from '../visual-plan.js';
const text='في عام 2021 بدأت الفكرة، في عام 2022 ظهرت أول تجربة، في عام 2024 اكتمل التطوير، في عام 2026 بدأت الانطلاقة.';
const scenes=splitScenes('# حكاية فكرة بتكبر\n[رسمة: فكرة + ترس + صاروخ]\n'+text,210);
const plan=createVisualPlan(scenes,{mode:'timeline',overrides:[{index:0,sourceText:scenes[0].text,type:'timeline',labels:['بداية الفكرة','أول تجربة','تطوير المشروع','الانطلاقة'],dates:['٢٠٢١','٢٠٢٢','٢٠٢٤','٢٠٢٦']}]});
export const TIMELINE_DEMO={size:'youtube',width:1280,height:720,duration:8,style:'explainer',place:'bottom',palette:'amber',video:'',narration:'',music:'',sfx:false,grain:false,grade:'none',progress:false,cut:false,thumb:false,transitionIn:'none',words:wordTimings(text,[],7.6),scenes:buildSceneMeta(scenes,[{start:0,end:8}],[],plan),segments:[],elements:[],lowerThird:'',hook:'',cta:''};
