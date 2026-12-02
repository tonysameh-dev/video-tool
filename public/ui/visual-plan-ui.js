(() => {
  const el = id => document.getElementById(id);
  const motionOf = (index, s) => {const k=(el('visual-motion-'+index)||{}).value;if(k===undefined)return undefined;if(!k)return null;const raw=((el('visual-motion-values-'+index)||{}).value||'').split(',').map(x=>x.trim()).filter(Boolean).map(Number).filter(Number.isFinite);const o=s.motion&&s.motion.kind===k?s.motion:{};const lab=((el('visual-motion-labels-'+index)||{}).value||'').split('|').map(x=>x.trim()).filter(Boolean);const out={...o,kind:k,values:raw.length?raw:(o.values||[]),labels:lab.length?lab:(o.labels||[])};if(k==='screen'){const md=(el('visual-motion-media-'+index)||{}).value;if(md!==undefined)out.media=md;const zx=el('visual-motion-zx-'+index),zy=el('visual-motion-zy-'+index);if(zx&&zy&&zx.value!==''&&zy.value!=='')out.zoom=[Number(zx.value),Number(zy.value)];else delete out.zoom;}return out;};
  const names = {classic:'الرسومات الأصلية',process:'خطوات مترابطة',compare:'مقارنة',cause:'سبب ونتيجة',diagram:'شرح بعناصر',timeline:'خط زمني متحرك'};
  let signature = '', scenes = [], assets = [], motions = [];
  const inputs = () => ({script:el('storyText').value.trim(),fast:el('storyFast').checked,disclaimer:el('storyDisclaimer').checked,visualMode:el('visualMode').value,director:el('directorOn').checked,groqKey:el('directorOn').checked?el('groqKey').value.replace(/[^\x21-\x7E]/g,''):''});
  const key = () => JSON.stringify(inputs());
  const node = (tag, text, cls) => {const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  function setStatus(text){el('visualPlanStatus').textContent=text;}
  function changed() {
    if(signature && signature!==key()){
      el('visualPlanCards').style.opacity='.48';
      setStatus('السكريبت أو تقسيمه اتغيّر. حدّث الخطة قبل التصدير.');
    }
  }
  function overrides(validate=false){
    return scenes.map((s,index)=>{
      const type=el('visual-type-'+index).value;
      const rawLabels=el('visual-labels-'+index).value.trim().split('\n').map(s=>s.trim());
      if(validate && type==='timeline' && rawLabels.some(s=>!s))throw new Error('المشهد '+(index+1)+': امسح السطور الفاضية من عناوين المحطات عشان ترتيب التواريخ يفضل مضبوط');
      const labels=rawLabels.filter(Boolean);
      const dates=el('visual-dates-'+index).value.split('\n').map(s=>s.trim());
      if(validate && type!=='classic' && labels.length<2)throw new Error('المشهد '+(index+1)+': اكتب عنوانين على الأقل أو اختار الرسومات الأصلية');
      if(validate && labels.some(s=>s.length>80))throw new Error('المشهد '+(index+1)+': خلي كل عنوان ٨٠ حرف أو أقل');
      const max=type==='process'||type==='timeline'?4:type==='diagram'?3:2;
      if(validate && type!=='classic' && labels.length>max)throw new Error('المشهد '+(index+1)+': النوع ده يدعم لحد '+max+' عناوين');
      if(validate && type==='timeline' && dates.some(d=>d.length>24))throw new Error('المشهد '+(index+1)+': خلي التاريخ ٢٤ حرف أو أقل');
      if(validate && type==='timeline' && dates.slice(labels.length).some(Boolean))throw new Error('المشهد '+(index+1)+': فيه تاريخ من غير محطة مقابله');
      return {index,sourceText:s.text,type,labels,asset:(el('visual-asset-'+index)||{}).value||'',motion:motionOf(index,s),...(type==='timeline'?{dates:labels.map((_,i)=>dates[i]||'')}:{})};
    });
  }
  function paint(){
    const host=el('visualPlanCards');host.replaceChildren();host.style.opacity='1';
    scenes.forEach((s,index)=>{
      const card=node('div',undefined,'visual-scene-card');
      const heading=node('strong','مشهد '+(index+1)+(s.title?' · '+s.title:''));card.append(heading);
      card.append(node('p',s.text,'visual-source'));
      if(assets.length){const al=node('label','رسمة من المكتبة (توضيحية)');al.htmlFor='visual-asset-'+index;card.append(al);const as=node('select');as.id='visual-asset-'+index;const none=node('option','بدون');none.value='';as.append(none);assets.forEach(a=>{const o=node('option',a.label);o.value=a.key;as.append(o);});as.value=s.asset||'';card.append(as);}
      if(motions.length){const ml=node('label','أنيميشن توضيحي (اختياري)');ml.htmlFor='visual-motion-'+index;card.append(ml);const ms=node('select');ms.id='visual-motion-'+index;const mn=node('option','بدون');mn.value='';ms.append(mn);motions.forEach(a=>{const o=node('option',a.label);o.value=a.key;ms.append(o);});ms.value=(s.motion&&s.motion.kind)||'';card.append(ms);
        const mv=node('input');mv.id='visual-motion-values-'+index;mv.style.cssText='display:block;width:100%;box-sizing:border-box;margin-top:6px';mv.placeholder='أرقام من النص، مفصولة بفاصلة (مثال: 50,60)';mv.value=((s.motion&&s.motion.values)||[]).join(',');card.append(mv);const mb=node('input');mb.id='visual-motion-labels-'+index;mb.style.cssText='display:block;width:100%;box-sizing:border-box;margin-top:6px';mb.placeholder='للمشاهد المباشرة: عبارات من النص مفصولة بـ | (مثال: الادعاء | المفهوم | النتيجة)';mb.value=((s.motion&&s.motion.labels)||[]).join(' | ');card.append(mb);
        const sb=node('div');sb.id='visual-screen-box-'+index;card.append(sb);
        const paintScreen=()=>{sb.textContent='';if(ms.value!=='screen')return;const media=(window.storyMedia?window.storyMedia():{images:[],clips:[]});const files=[...media.images,...media.clips];
          sb.append(node('label','صورة/تسجيل المشهد (شرح الشاشة)'));const msel=node('select');msel.id='visual-motion-media-'+index;const d0=node('option','تلقائي: صور بالتناوب');d0.value='';msel.append(d0);files.forEach(f=>{const o=node('option',(/\.(mp4|webm|mov)$/i.test(f)?'🎬 ':'🖼 ')+f.replace(/^uploads\/\d+_/,''));o.value=f;msel.append(o);});msel.value=(s.motion&&s.motion.media)||'';sb.append(msel);
          const zx=node('input');zx.type='hidden';zx.id='visual-motion-zx-'+index;const zy=node('input');zy.type='hidden';zy.id='visual-motion-zy-'+index;const z=s.motion&&s.motion.zoom;zx.value=z?z[0]:'';zy.value=z?z[1]:'';sb.append(zx,zy);
          const hint=node('p','اضغط على الصورة لتحديد مكان الزوم (الإطار المضيء). بدون ضغط: الزوم على وسط-أعلى الصورة.','visual-source');const wrap=node('div');wrap.style.cssText='position:relative;max-width:320px;cursor:crosshair;margin:6px 0';const img=node('img');img.style.cssText='width:100%;display:block;border-radius:8px';const dot=node('div');dot.style.cssText='position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border:3px solid #22D3EE;border-radius:50%;pointer-events:none;display:none';wrap.append(img,dot);
          const showDot=()=>{if(zx.value!==''){dot.style.display='block';dot.style.left=(Number(zx.value)*100)+'%';dot.style.top=(Number(zy.value)*100)+'%';}else dot.style.display='none';};
          const load=()=>{const f=msel.value||(media.images[0]||'');if(!f){img.removeAttribute('src');wrap.style.display='none';hint.style.display='none';return;}wrap.style.display='';hint.style.display='';img.src=/\.(mp4|webm|mov)$/i.test(f)?'/api/frame?file='+encodeURIComponent(f)+'&at=1&w=480':'/media/'+f;};
          msel.onchange=()=>{zx.value='';zy.value='';load();showDot();changed();};wrap.onclick=ev=>{const r=img.getBoundingClientRect();zx.value=Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width)).toFixed(2);zy.value=Math.min(1,Math.max(0,(ev.clientY-r.top)/r.height)).toFixed(2);showDot();changed();};
          const clr=node('button','مسح الزوم');clr.type='button';clr.onclick=()=>{zx.value='';zy.value='';showDot();};sb.append(wrap,hint,clr);load();showDot();};
        ms.addEventListener('change',paintScreen);paintScreen();}
      const label=node('label','تكوين المشهد');label.htmlFor='visual-type-'+index;card.append(label);
      const select=node('select');select.id='visual-type-'+index;
      Object.entries(names).forEach(([value,text])=>{const o=node('option',text);o.value=value;select.append(o);});
      select.value=s.visual.type;card.append(select);
      const ll=node('label','عناوين العناصر، كل عنوان في سطر');ll.htmlFor='visual-labels-'+index;card.append(ll);
      const area=node('textarea');area.id='visual-labels-'+index;area.value=s.visual.labels.join('\n');area.rows=4;area.maxLength=324;card.append(area);
      const dateBox=node('div');
      const dl=node('label','التواريخ / أسماء الفترات، بنفس ترتيب العناوين');dl.htmlFor='visual-dates-'+index;dateBox.append(dl);
      const dates=node('textarea');dates.id='visual-dates-'+index;dates.rows=4;dates.maxLength=100;dates.value=(s.visual.dates||[]).join('\n');dates.placeholder='١٩٩٠\n٢٠٠٠\n٢٠١٠\n٢٠٢٠';dateBox.append(dates);
      dateBox.append(node('div','كل سطر يقابل محطة. سيب سطر فاضي لو المحطة من غير تاريخ. ممكن تكتب سنة أو فترة زي «المرحلة الأولى». لا نضيف تواريخ من عندنا، ولا نرتب المحطات تلقائيًا.','note'));card.append(dateBox);
      card.append(node('div','خط زمني/خطوات: ٢–٤ عناصر · مقارنة/سبب ونتيجة: عنصرين · شرح: ٢–٣ عناصر. العناوين والتواريخ بصرية فقط، الصوت يفضل السكريبت الأصلي.','note'));
      const hint=node('div','','note');card.append(hint);
      const update=()=>{
        area.disabled=select.value==='classic';dateBox.hidden=select.value!=='timeline';
        hint.textContent=select.value==='classic'?'الرسومات والصور والعدادات القديمة هتفضل زي ما هي.':select.value==='timeline'?'راجع التواريخ وأسماء المحطات. الحركة موزعة على مدة المشهد، والمسافات متساوية للعرض وليست مقياسًا زمنيًا. لو المحطات اتقسمت على مشاهد كتير، اقفل الإيقاع السريع أو قصّر النص.':'الرسم المقترح يستخدم كلمات المشهد ورسوماته الأصلية. راجع العلاقة والعناوين قبل التصدير.';
      };
      select.addEventListener('change',update);update();host.append(card);
    });
  }
  async function load(){
    const btn=el('visualPlanBtn');btn.disabled=true;
    try{
      const body=inputs();if(!body.script)throw new Error('اكتب السكريبت الأول');
      setStatus('بيجهّز اقتراحات المشاهد، بدون توليد صوت…');
      const captured=JSON.stringify(body);
      const r=await fetch('/api/story-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:captured});
      const raw=await r.text();let j;try{j=JSON.parse(raw);}catch(e){throw new Error('السيرفر رجّع رد غير متوقع ('+r.status+')');}if(!r.ok)throw new Error(j.error||'تعذّر تجهيز الخطة');
      if(captured!==key())throw new Error('السكريبت اتغيّر أثناء التحضير، اضغط تحديث الخطة');
      scenes=j.scenes;assets=j.assets||[];motions=j.motions||[];signature=captured;paint();
      setStatus('الخطة جاهزة: '+scenes.length+' مشهد. الاقتراحات مش فهم مضمون للنص، راجعها وعدّل نوع كل مشهد وعناوينه.');
      return true;
    }catch(e){setStatus(e.message);return false;}
    finally{btn.disabled=false;}
  }
  el('visualPlanBtn').addEventListener('click',load);
  ['storyText','storyFast','storyDisclaimer','visualMode','directorOn'].forEach(id=>el(id).addEventListener(id==='storyText'?'input':'change',changed));
  window.visualSceneReview={
    async beforeRender(){
      if(el('visualMode').value==='classic')return true;
      if(!scenes.length)return true;
      if(signature!==key()){
        await load();el('advOpts')?.setAttribute('open','');el('visualPlanSection').scrollIntoView({behavior:'smooth',block:'start'});return false;
      }
      return true;
    },
    payload(){
      const mode=el('visualMode').value;
      if(mode==='classic'||!scenes.length)return {visualMode:mode,visualPlan:[]};
      return {visualMode:mode,visualPlan:overrides(true)};
    }
  };
})();
