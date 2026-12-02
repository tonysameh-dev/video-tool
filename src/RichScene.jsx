import {TimelineScene} from './TimelineScene';
import React from 'react';
import {spring} from 'remotion';
import {ART} from './Arts';

const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => {const p = clamp(n); return p * p * (3 - 2 * p);};
const CREAM = '#F4EBDD';
const SECOND = '#67D9C5';

function Connector({a, b, progress, accent, bent = false, id, scale = 1}) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = bent
    ? `M ${a.x} ${a.y} C ${a.x + dx * .05} ${a.y + dy * .65}, ${a.x + dx * .95} ${a.y + dy * .35}, ${b.x} ${b.y}`
    : `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
  const p = smooth(progress);
  const tx = bent ? (1-p)**3*a.x + 3*(1-p)**2*p*(a.x+dx*.05) + 3*(1-p)*p*p*(a.x+dx*.95) + p**3*b.x : a.x + dx*p;
  const ty = bent ? (1-p)**3*a.y + 3*(1-p)**2*p*(a.y+dy*.65) + 3*(1-p)*p*p*(a.y+dy*.35) + p**3*b.y : a.y + dy*p;
  return <g opacity={progress > 0 ? 1 : 0}>
    <defs><marker id={id} markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0 L9 4.5 L0 9" fill="none" stroke={accent} strokeWidth="1.4" /></marker></defs>
    <path d={d} stroke="#314459" fill="none" strokeWidth={2*scale} strokeDasharray={`${5*scale} ${8*scale}`} />
    <path d={d} stroke={accent} fill="none" strokeWidth={4*scale} strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1-p} markerEnd={p > .98 ? `url(#${id})` : undefined} />
    {p > 0 && p < 1 ? <circle cx={tx} cy={ty} r={7*scale} fill={CREAM} /> : null}
  </g>;
}

function VisualNode({node, f, fps, delay, accent, font, active, compact = false, scale = 1}) {
  const lf = f - delay;
  const entry = spring({frame: lf, fps, config: {damping: 18, stiffness: 125}});
  const op = clamp(lf / 8);
  const C = ART[node.art] || ART.bulb;
  const icon = compact ? Math.min(node.w * .24, node.h * .68) : Math.min(node.w * .62, node.h * .55);
  const size = Math.max(17*scale, Math.min(node.w * (compact ? .067 : .082), node.h * .135, (node.label.length > 45 ? 25 : 38)*scale));
  return <div style={{position: 'absolute', left: node.x-node.w/2, top: node.y-node.h/2, width: node.w, height: node.h,
    opacity: op, transform: `translateY(${(1-entry)*25}px) scale(${.88+.12*entry})`, borderRadius: Math.min(26,node.w*.08),
    background: active ? 'linear-gradient(145deg, rgba(29,58,65,.98), rgba(14,28,43,.98))' : 'linear-gradient(145deg, rgba(24,37,57,.97), rgba(11,22,37,.97))',
    border: `2px solid ${active ? SECOND : accent+'88'}`, boxShadow: active ? '0 12px 45px #67D9C522' : '0 12px 35px #0005',
    display: 'flex', flexDirection: compact ? 'row-reverse' : 'column', alignItems: 'center', justifyContent: 'center', gap: compact ? node.w*.04 : node.h*.035, padding: node.w*.055, boxSizing: 'border-box'}}>
    <div style={{width: icon, height: icon, flexShrink: 0, transform: `translateY(${Math.sin(Math.max(0,lf)*.055)*2}px)`}}><C f={Math.max(0,lf)} fps={fps} accent={active ? SECOND : accent} /></div>
    <div style={{direction: 'rtl', fontFamily: font, color: CREAM, fontSize: size, fontWeight: 800, textAlign: 'center', lineHeight: 1.4,
      minWidth: 0, overflowWrap: 'anywhere', maxWidth: compact ? node.w*.63 : '100%', display: '-webkit-box', WebkitLineClamp: compact ? 2 : 3, WebkitBoxOrient: 'vertical', overflow: 'hidden'}}>{node.label}</div>
  </div>;
}

export const RichScene = ({visual, f, fps, durF, width, height, accent, font, sceneIndex = 0}) => {
  if (!visual || visual.type === 'classic' || visual.labels.length < 2) return null;
  if (visual.type === 'timeline') return <TimelineScene {...{visual, f, fps, durF, width, height, accent, font}} />;
  const portrait = height > width;
  const scale = Math.min(width,height)/720;
  const type = visual.type;
  const rw = width * .88, rh = height * (portrait ? .43 : .51);
  const ox = width * .06, oy = height * (portrait ? .205 : .205);
  const count = type === 'process' ? Math.min(4, visual.labels.length) : type === 'diagram' ? Math.min(3,visual.labels.length) : 2;
  const beat = Math.max(fps*.35, Math.min(fps*.95, durF*.65 / Math.max(1,count-1)));
  const bf = Array.isArray(visual.beats) && visual.beats.length >= count ? visual.beats.slice(0, count).map(t => Math.round(t * fps)) : null;
  const active = bf ? Math.max(0, bf.reduce((a, t, i) => f >= t ? i : a, 0)) : Math.min(count-1,Math.max(0,Math.floor((f-fps*.15)/beat)));
  const nodes = Array.from({length: count}, (_,i) => {
    let x,y,w,h;
    if (type === 'process') {
      if (portrait) {w=rw*.90; h=rh*(count===4 ? .205 : count===3 ? .255 : .36); x=rw*.5; y=rh*(.5+(i-(count-1)/2)*(count===4 ? .25 : count===3 ? .35 : .55));}
      else {w=rw/(count+.45); h=rh*.76; x=rw*(1-(i+.5)/count); y=rh*.5;}
    } else if (type === 'compare') {
      w=rw*.455; h=rh*.80; x=rw*(i===0 ? .755 : .245); y=rh*.5;
    } else if (type === 'cause') {
      if(portrait) {w=rw*.78; h=rh*.33; x=rw*(i===0 ? .58 : .42); y=rh*(i===0 ? .21 : .79);}
      else {w=rw*.36;h=rh*.74;x=rw*(i===0 ? .79 : .21);y=rh*.5;}
    } else {
      if(portrait){w=rw*.43;h=rh*.36; x=i===0 ? rw*.5 : rw*(i===1 ? .77 : .23);y=i===0 ? rh*.19 : rh*.79;}
      else {w=rw*.265;h=rh*.66;x=rw*(i===0 ? .5 : i===1 ? .845 : .155);y=i===0 ? rh*.38 : rh*.59;}
    }
    return {x,y,w,h,label:visual.labels[i],art:visual.arts[i]};
  });
  const edges=[];
  if(type==='process'||type==='cause')for(let i=1;i<count;i++)edges.push([i-1,i]);
  if(type==='diagram')for(let i=1;i<count;i++)edges.push([0,i]);
  const endpoint=(a,b)=>{
    const dx=b.x-a.x,dy=b.y-a.y;
    const factor=Math.min((a.w*.5+8*scale)/Math.max(.001,Math.abs(dx)),(a.h*.5+8*scale)/Math.max(.001,Math.abs(dy)));
    return {x:a.x+dx*factor,y:a.y+dy*factor};
  };
  return <div style={{position:'absolute',left:ox,top:oy,width:rw,height:rh}}>
    <svg width={rw} height={rh} style={{position:'absolute',overflow:'visible'}}>
      {type==='compare'?<><line x1={rw/2} y1={rh*.08} x2={rw/2} y2={rh*.92} stroke="#52627A" strokeWidth="2" strokeDasharray="4 10" /><circle cx={rw/2} cy={rh/2} r={portrait?8:12} fill={accent}/></>:null}
      {edges.map(([a,b],i)=><Connector key={i} a={endpoint(nodes[a],nodes[b])} b={endpoint(nodes[b],nodes[a])} progress={bf ? (f-(bf[b]-fps*.3))/(fps*.55) : (f-(i+.45)*beat)/(beat*.65)} accent={i%2?SECOND:accent} bent={portrait || type==='diagram'} scale={scale} id={`scene-${sceneIndex}-edge-${i}`} />)}
    </svg>
    {nodes.map((node,i)=><VisualNode key={i} node={node} f={f} fps={fps} delay={bf ? bf[i] : Math.round(i*beat)} accent={accent} font={font} active={active===i} compact={portrait && (type==='process'||type==='cause')} scale={scale} />)}
  </div>;
};
