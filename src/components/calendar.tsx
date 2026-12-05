"use client";
import { useId, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { today, validDate } from "@/lib/dates";
import { WorkspaceLink } from "./workspace-link";

function offsetMonth(month: string, offset: number) {
  const date = new Date(month + "-01T12:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}
function monthTitle(month: string) {
  return month.slice(0,4) + "年" + Number(month.slice(5)) + "月";
}
function Calendar({ month, move, selected, choose, marks = [], max, months = false }: {
  month: string; move: (m:string)=>void; selected:string; choose:(date:string)=>void;
  marks?: string[]; max?:string; months?:boolean;
}) {
  const start = new Date(month + "-01T12:00:00Z");
  start.setUTCDate(1 - (start.getUTCDay()+6)%7);
  return <div className="calendar">
    <div className="cal-head"><strong aria-live="polite">{months ? month.slice(0,4)+"年" : monthTitle(month)}</strong>
      {[-1,1].map(n=><button type="button" key={n} aria-label={(n<0?"上一":"下一")+(months?"年":"月")} onClick={()=>move(offsetMonth(month,n*(months?12:1)))}>{n<0?<ChevronLeft size={17}/>:<ChevronRight size={17}/>}</button>)}
    </div>
    {months ? <div className="cal-months">{Array.from({length:12},(_,i)=>{
      const value=month.slice(0,4)+"-"+String(i+1).padStart(2,"0");
      return <button type="button" key={value} aria-pressed={selected===value} onClick={()=>choose(value)}>{i+1}月</button>;
    })}</div> : <div className="cal-grid">
      {Array.from("一二三四五六日",d=><small key={d}>{d}</small>)}
      {Array.from({length:42},(_,i)=>{
        const date = new Date(start.getTime()+i*86400000).toISOString().slice(0,10);
        const marked=marks.includes(date);
        return <button type="button" key={date} aria-label={date+(marked?" 有续费":"")} aria-pressed={date===selected} disabled={!!max && date>max} data-out={date.slice(0,7)!==month} data-event={marked} onClick={()=>choose(date)}>{Number(date.slice(8))}</button>;
      })}
    </div>}
  </div>;
}

export function DateField({name,label,initial="",max,months=false}:{name:string;label:string;initial?:string;max?:string;months?:boolean}) {
  const [value,setValue]=useState(initial), [month,move]=useState((initial||today()).slice(0,7));
  const dialog=useRef<HTMLDialogElement>(null), input=useRef<HTMLInputElement>(null), id=useId();
  function update(v:string) {
    setValue(v);
    const valid = months ? /^\d{4}-(0[1-9]|1[0-2])$/.test(v) : validDate(v);
    input.current?.setCustomValidity(v && (!valid || (max && v>max)) ? "请输入有效的"+label+(max?"（最晚 "+max+"）":"") : "");
  }
  return <div className="date-field"><label htmlFor={id}>{label}</label><div className="date-control">
    <input ref={input} id={id} name={name} value={value} onChange={e=>update(e.target.value)} placeholder={months?"年-月":"年-月-日"} required/>
    <button type="button" aria-label={"选择"+label} onClick={()=>{move((validDate(months?value+"-01":value)?value:today()).slice(0,7)); dialog.current?.showModal()}}><CalendarDays size={18}/></button>
  </div><dialog className="cal-dialog" ref={dialog} aria-label={"选择"+label}>
    <Calendar month={month} move={move} months={months} max={max} selected={value} choose={v=>{update(v);dialog.current?.close()}}/>
    <button type="button" onClick={()=>dialog.current?.close()}>取消</button>
  </dialog></div>;
}
export function RenewalCalendar({items,day}:{items:{id:string;name:string;due:string;fee:number}[];day:string}) {
  const [month,setMonth]=useState(day.slice(0,7)),[selected,select]=useState("");
  const visible=items.filter(i=>selected?i.due===selected:i.due.startsWith(month)).sort((a,b)=>a.due.localeCompare(b.due));
  return <section className="renewals"><h2>续费日历</h2><div className="renewal-layout">
    <Calendar month={month} selected={selected} marks={items.map(i=>i.due)} move={m=>{setMonth(m);select("")}} choose={d=>{setMonth(d.slice(0,7));select(d)}}/>
    <div className="renewal-agenda"><div className="cal-head"><strong>{selected||monthTitle(month)} · {visible.length} 个账号</strong>{selected&&<button type="button" onClick={()=>select("")}>看整月</button>}</div>
      {visible.map(i=><WorkspaceLink className="resource-row" key={i.id} href={"/workspace?view=accounts&id="+encodeURIComponent(i.id)}><span>{i.due.slice(5)}　{i.name} · {i.id}</span><strong>¥{i.fee.toLocaleString("zh-CN")} / 月</strong></WorkspaceLink>)}
      {!visible.length&&<p>没有账号到期。</p>}
    </div></div></section>;
}
