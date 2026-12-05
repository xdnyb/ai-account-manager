"use client";
import { useLayoutEffect, useRef } from "react";
import { money } from "@/lib/mock";

const brands: Record<string,[string,string]> = {
  ChatGPT:["#10a37f","openai"], Claude:["#d97757","claude"], Codex:["#796bff","codex"],
  DeepSeek:["#4d6bfe","deepseek"], MiniMax:["#e2167e","minimax"], Seedance:["#00b9c9","bytedance"],
};
type Group = {name:string;total:number};

export function SpendingChart({groups,ring=false,tools=true}:{groups:Group[];ring?:boolean;tools?:boolean}) {
  const chart=useRef<SVGSVGElement>(null);
  const values=groups.filter(g=>g.total>0);
  const total=values.reduce((sum,g)=>sum+g.total,0);
  const shown=values.length>8 ? [...values.slice(0,7),{name:"其他",total:values.slice(7).reduce((s,g)=>s+g.total,0)}] : values;
  let end=0;
  const slices=shown.map((g,i)=>{
    const start=end;
    end+=g.total/total;
    const angle=(start+end)*Math.PI-Math.PI/2;
    const brand=tools ? brands[g.name] : undefined;
    return {...g, start,end,x:Math.cos(angle),y:Math.sin(angle),labelY:0,logo:brand?.[1],color:brand?.[0]??`hsl(${(208+i*137.5)%360} 68% 48%)`};
  });
  for(const right of [true,false]){
    const side=slices.filter(s=>(s.x>=0)===right).sort((a,b)=>a.y-b.y);
    side.forEach((s,i)=>{s.labelY=side.length===1?100:24+i*152/(side.length-1)});
  }
  useLayoutEffect(()=>{
    if(!ring || !chart.current || !total || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    try {if(sessionStorage.getItem("subscription-ring-seen"))return;sessionStorage.setItem("subscription-ring-seen","1")}catch{return}
    chart.current.querySelectorAll(".ring-cover").forEach((el,i)=>el.animate([{transform:"rotate(0deg)"},{transform:"rotate(180deg)"}],{duration:i?150:100,delay:i?100:0,fill:"both",easing:i?"cubic-bezier(.23,1,.32,1)":"linear"}));
  },[ring,total]);
  if(!total)return <p>暂无付费订阅。</p>;
  return <><svg ref={chart} className="spending-graph" viewBox="0 0 560 200" role="img" aria-label={groups.map(g=>g.name+" "+money(g.total)).join("，")}>
    <foreignObject x="208" y="28" width="144" height="144"><div className={"subscription-ring"+(ring?"":" solid-pie")} style={{width:144,background:"conic-gradient("+slices.map(s=>s.color+" "+s.start*100+"% "+s.end*100+"%").join(",")+")"}}>
      {ring && ["right","left"].map(side=><div key={side} className={"ring-half "+side}><span className="ring-cover"/></div>)}
    </div></foreignObject>
    {slices.map(s=>{
      const right=s.x>=0, edge=right?380:180, label=right?388:172;
      const cx=280+s.x*57,cy=100+s.y*57;
      return <g key={s.name}><title>{s.name} · {money(s.total)}</title>
        <polyline points={`${280+s.x*72},${100+s.y*72} ${right?367:193},${s.labelY} ${edge},${s.labelY}`} stroke={s.color} fill="none"/>
        <text x={label} y={s.labelY-2} textAnchor={right?"start":"end"}>{s.name.length>17?s.name.slice(0,16)+"…":s.name}</text>
        <text className="chart-value" x={label} y={s.labelY+14} textAnchor={right?"start":"end"}>{money(s.total)}</text>
        {s.logo && s.end-s.start>.045 && <><circle cx={cx} cy={cy} r="10" fill="white"/><image href={"/tool-icons/"+s.logo+".svg"} x={cx-7} y={cy-7} width="14" height="14"/></>}
      </g>;
    })}
  </svg>
    {ring && <ul className="tool-cost-legend" aria-label="各工具月费">{slices.map(s=><li key={s.name}>
      <span aria-hidden="true" style={{background:s.color}}/><span>{s.name}</span><b>{money(s.total)}</b>
    </li>)}</ul>}
  </>;
}
