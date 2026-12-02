import React from 'react';
import {spring} from 'remotion';
import {ART} from './Arts';

const clamp = n => Math.max(0, Math.min(1, n));
const ease = n => {const p = clamp(n); return p*p*(3-2*p);};
export const TimelineScene = ({visual, f, fps, durF, width, height, accent, font}) => {
  const portrait = height > width;
  const s = Math.min(width, height)/720;
  const labels = visual.labels.slice(0,4);
  const n = labels.length;
  const w = width*.88, h = height*(portrait ? .44 : .52);
  const beat = Math.max(1, (durF - Math.min(fps*.55, durF*.15))/(n));
  const cursor = clamp((f-fps*.18)/(beat*(n-1)))*(n-1);
  const active = Math.min(n-1, Math.max(0, Math.floor((f-fps*.18)/beat)));
  const point = i => portrait ? {x:w*.91, y:h*(n===4?.13+.74*i/(n-1):n===3?.17+.66*i/(n-1):.21+.58*i)} : {x:w*(.89-.78*i/(n-1)), y:h*.78};
  const a = point(0), b = point(n-1);
  const path = `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
  const dot = point(cursor);
  return <div style={{position:'absolute',left:width*.06,top:height*.205,width:w,height:h,fontFamily:font}}>
    <svg width={w} height={h} style={{position:'absolute',overflow:'visible'}}>
      <path d={path} fill="none" stroke="#314459" strokeWidth={5*s} strokeLinecap="round" />
      <path d={path} fill="none" stroke={accent} strokeWidth={5*s} strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1-cursor/(n-1)} />
      <circle cx={dot.x} cy={dot.y} r={12*s} fill={accent} opacity=".2" />
      {labels.map((_,i) => {const p=point(i);return <g key={i}>
        <circle cx={p.x} cy={p.y} r={(active===i?12:8)*s} fill={i<=active?accent:'#192A40'} stroke={i<=active?accent:'#64748B'} strokeWidth={3*s}/>
        {active===i ? <circle cx={p.x} cy={p.y} r={(18+Math.sin(f*.08)*3)*s} fill="none" stroke={accent} opacity=".4" strokeWidth={2*s}/> : null}
      </g>;})}
    </svg>
    {labels.map((label,i) => {
      const p=point(i), focused=active===i, entered=f>=i*beat;
      const pop=spring({frame:Math.max(0,f-i*beat),fps,config:{damping:20,stiffness:110}});
      const C=ART[visual.arts?.[i]] || ART.bulb;
      const cw=portrait?w*.77:w*.225;
      const ch=portrait?h*(n===4?.235:n===3?.29:.38):h*.66;
      const x=portrait?w*.02:p.x-cw/2;
      const y=portrait?p.y-ch/2:h*.015;
      const date=String(visual.dates?.[i]||'');
      return <React.Fragment key={i}>
        <div style={{position:'absolute',left:x,top:y,width:cw,height:ch,boxSizing:'border-box',borderRadius:20*s,border:`${focused?2.5:1.5}px solid ${focused?accent:'#45546A'}`,background:focused?'linear-gradient(140deg,#193D45,#102238)':'linear-gradient(140deg,#17273B,#101C2E)',boxShadow:focused?`0 8px 35px ${accent}22`:'none',opacity:entered?1:.38,transform:`translateY(${entered?(1-pop)*12:0}px) scale(${focused?1.025:1})`,display:'flex',flexDirection:portrait?'row-reverse':'column',alignItems:'center',justifyContent:'center',gap:portrait?14*s:9*s,padding:portrait?12*s:16*s}}>
          <div style={{width:(portrait?65:82)*s,height:(portrait?65:82)*s,flexShrink:0}}><C f={Math.max(0,f-i*beat)} fps={fps} accent={focused?accent:'#8CA7B6'}/></div>
          <div style={{direction:'rtl',textAlign:portrait?'right':'center',minWidth:0,flex:portrait?1:undefined}}>
            {portrait&&date?<div style={{fontSize:22*s,fontWeight:900,color:accent,marginBottom:4*s,overflowWrap:'anywhere',lineHeight:1.1}}>{date}</div>:null}
            <div style={{fontSize:(label.length>60?(portrait?20:18):label.length>45?20:portrait?24:28)*s,color:'#F4EBDD',lineHeight:1.25,fontWeight:800,overflowWrap:'anywhere',display:'-webkit-box',WebkitLineClamp:portrait?3:5,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{label}</div>
          </div>
        </div>
        {!portrait?<div style={{position:'absolute',top:h*.87,left:p.x-cw*.53,width:cw*1.06,textAlign:'center',direction:'rtl',fontWeight:900,fontSize:(date.length>12?21:29)*s,color:focused?accent:'#B1C1D0',lineHeight:1.15,overflowWrap:'anywhere'}}>{date || `محطة ${i+1}`}</div>:null}
      </React.Fragment>;
    })}
    <div style={{position:'absolute',top:h+14*s,left:0,right:0,textAlign:'center',direction:'rtl',fontSize:14*s,letterSpacing:'.02em',color:'#91A6BA'}}>ترتيب المحطات · المسافات لا تمثل المدة الزمنية</div>
  </div>;
};
