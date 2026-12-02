import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia,renderStill} from '@remotion/renderer';
import {VISUAL_DEMO} from '../examples/visual-demo.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'out');fs.mkdirSync(out,{recursive:true});
const browserExecutable=process.env.REMOTION_BROWSER_EXECUTABLE || ['/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>fs.existsSync(p));
const browser={...(browserExecutable?{browserExecutable}:{}),chromiumOptions:{disableWebSecurity:false}};
const serveUrl=await bundle({entryPoint:path.join(root,'src/index.jsx'),publicDir:path.join(root,'public')});
const landscape=process.argv.includes('--landscape');
const props={...VISUAL_DEMO,...(landscape?{width:1280,height:720,size:'youtube',place:'bottom'}:{})};
const composition=await selectComposition({serveUrl,id:'VisualDemo',inputProps:props,...browser});
const suffix=landscape?'landscape':'portrait';
for(const [name,frame] of [['process',100],['compare',250],['cause',400],['diagram',550],['classic',700]]){
 await renderStill({serveUrl,composition,inputProps:props,frame,output:path.join(out,`visual-${suffix}-${name}.png`),...browser});
}
if(!process.argv.includes('--stills')){
 await renderMedia({serveUrl,composition,inputProps:props,outputLocation:path.join(out,`visual-demo-${suffix}.mp4`),codec:'h264',crf:21,concurrency:1,...browser});
}
console.log(`Rendered ${suffix} visual demo. Silent fixture, no speech API was used.`);
