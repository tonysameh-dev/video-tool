import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia,renderStill} from '@remotion/renderer';
import {TIMELINE_DEMO} from '../examples/timeline-demo.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'out');fs.mkdirSync(out,{recursive:true});
const browserExecutable=process.env.REMOTION_BROWSER_EXECUTABLE || ['/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>fs.existsSync(p));
const browser={...(browserExecutable?{browserExecutable}:{}),chromiumOptions:{disableWebSecurity:false}};
const serveUrl=await bundle({entryPoint:path.join(root,'src/index.jsx'),publicDir:path.join(root,'public')});
const portrait=process.argv.includes('--portrait');
const props={...TIMELINE_DEMO,...(portrait?{width:720,height:1280,size:'shorts'}:{})};
if(process.argv.includes('--stress')) {
  props.words=[];
  props.scenes=props.scenes.map(sc=>({...sc,visual:{...sc.visual,labels:Array.from({length:4},()=> 'محطة تجريبية بعنوان طويل لاختبار وضوح النص العربي وعدم خروجه من حدود التصميم'),dates:['الفترة التجريبية الأولى','٢٠٢٢','','المرحلة الأخيرة']}}));
}
const stationArg=process.argv.find(a=>/^--stations=[234]$/.test(a));
const stations=stationArg?Number(stationArg.split('=')[1]):4;
if(stations!==4)props.scenes=props.scenes.map(sc=>({...sc,visual:{...sc.visual,labels:sc.visual.labels.slice(0,stations),dates:sc.visual.dates.slice(0,stations),arts:sc.visual.arts.slice(0,stations)}}));
const composition=await selectComposition({serveUrl,id:'TimelineDemo',inputProps:props,...browser});
const suffix=(portrait?'portrait':'landscape')+(process.argv.includes('--stress')?'-stress':'')+(stations!==4?`-${stations}stations`:'');
for(const [name,frame] of [['start',20],['middle',110],['end',205]]){
 await renderStill({serveUrl,composition,inputProps:props,frame,output:path.join(out,`timeline-${suffix}-${name}.png`),...browser});
}
if(!process.argv.includes('--stills')){
 await renderMedia({serveUrl,composition,inputProps:props,outputLocation:path.join(out,`timeline-demo-${suffix}.mp4`),codec:'h264',crf:21,concurrency:1,...browser});
}
console.log(`Rendered ${suffix} timeline. Fictional silent fixture. No speech API was used.`);
