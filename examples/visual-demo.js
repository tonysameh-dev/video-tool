import {splitScenes,buildSceneMeta,wordTimings} from '../story-utils.js';
import {createVisualPlan} from '../visual-plan.js';
const blocks=[
 {type:'process',title:'من فكرة لانطلاقة',art:'bulb,gear,rocket',text:'ابدأ بفكرة، ثم رتّب خطتك، وبعدين ابدأ التنفيذ.',labels:['فكرة واضحة','خطة مترابطة','ابدأ التنفيذ']},
 {type:'compare',title:'نفس الرسومات، تكوين مختلف',art:'phone,book',text:'وقت على الموبايل، مقابل وقت للقراءة.',labels:['وقت على الموبايل','وقت للقراءة']},
 {type:'cause',title:'اربط الفكرة بنتيجتها',art:'target,check',text:'لما ترتّب خطواتك، تقدر تتابع اللي خلصته.',labels:['خطوات مرتبة','تابع اللي خلصته']},
 {type:'diagram',title:'الصورة بتشرح العلاقات',art:'bulb,users,laptop',text:'فكرة في المنتصف، ناس تناقشها، وأداة تساعد تنفيذها.',labels:['الفكرة','ناقشها مع فريقك','اختار الأداة']},
 {type:'classic',title:'والقديم يفضل موجود',art:'clock,heart,brain',text:'رسوماتك القديمة، والصور والكابشن، لسه متاحين زي ما هم.',labels:[]},
];
const scenes=blocks.map(b=>({...splitScenes('# '+b.title+'\n'+b.text,210)[0],art:b.art}));
const plan=createVisualPlan(scenes,{mode:'mixed',overrides:blocks.map((b,i)=>({index:i,sourceText:scenes[i].text,type:b.type,labels:b.labels}))});
const timeline=scenes.map((_,i)=>({start:i*5,end:(i+1)*5}));
const words=scenes.flatMap((s,i)=>wordTimings(s.text,[],4.4).map(w=>({...w,start:w.start+i*5,end:w.end+i*5})));
export const VISUAL_DEMO={size:'shorts',width:720,height:1280,duration:25,style:'explainer',place:'mid',palette:'amber',video:'',narration:'',music:'',sfx:false,grain:false,grade:'none',progress:false,cut:false,thumb:false,transitionIn:'none',words,scenes:buildSceneMeta(scenes,timeline,[],plan),segments:[],elements:[],lowerThird:'',hook:'',cta:''};
