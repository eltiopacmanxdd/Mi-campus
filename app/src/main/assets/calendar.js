'use strict';
(function(root){
  const pad=n=>String(n).padStart(2,'0');
  const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  function parseStamp(field){
    const m=field.value.trim().match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/i);
    if(!m)return null;
    const [y,mo,d,h,min,sec]=[+m[1],+m[2],+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0)];
    const wall=Date.UTC(y,mo-1,d,h,min,sec);
    if(mo<1||mo>12||d<1||new Date(wall).getUTCDate()!==d||h>23||min>59||sec>59)return null;
    if(!m[4])return new Date(y,mo-1,d,23,59);
    if(m[7])return new Date(wall);
    const tz=field.params.match(/TZID="?([^";]+)/i);
    if(!tz)return new Date(y,mo-1,d,h,min,sec);
    try{
      const dtf=new Intl.DateTimeFormat('en-GB',{timeZone:tz[1],hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});
      let t=wall;
      for(let i=0;i<2;i++){
        const q={};for(const part of dtf.formatToParts(t))q[part.type]=Number(part.value);
        t+=wall-Date.UTC(q.year,q.month-1,q.day,q.hour%24,q.minute,q.second);
      }
      return new Date(t);
    }catch{return null}
  }
  function fromICS(text, tasks=[]){
    const source=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').trim();
    if(!/^BEGIN:VCALENDAR\n/i.test(source)||!/\nEND:VCALENDAR$/i.test(source))throw Error('invalid');
    const incoming=new Map(),existing=new Map(tasks.filter(t=>t.uid).map(t=>[t.uid,t]));
    const stats={invalid:0,recurring:0,cancelled:0,duplicates:0,unchanged:0,total:0};
    let props=null,kind='',depth=0;
    // A nested VALARM may have its own SUMMARY. Never treat it as the assignment.
    for(const line of source.split('\n')){
      const start=line.match(/^BEGIN:(VEVENT|VTODO)\s*$/i);
      if(start){
        if(props)stats.invalid++;
        props=Object.create(null);kind=start[1].toUpperCase();depth=0;stats.total++;continue;
      }
      if(!props)continue;
      if(/^BEGIN:/i.test(line)){depth++;continue}
      if(/^END:/i.test(line)){
        if(depth>0){depth--;continue}
        const event=props;props=null;
        if(line.trim().toUpperCase()!=='END:'+kind){stats.invalid++;continue}
        const uid=(event.UID?.value||'').trim().slice(0,450);
        const recurrence=event['RECURRENCE-ID']?.value||'';
        const key=uid ? uid+'|'+recurrence : Symbol();
        const prev=incoming.get(key);
        if(prev){
          stats.duplicates++;
          if(Number(prev.SEQUENCE?.value||0)>Number(event.SEQUENCE?.value||0))continue;
        }
        incoming.set(key,event);continue;
      }
      if(depth)continue;
      const p=line.indexOf(':');if(p<1)continue;
      const params=line.slice(0,p);
      props[params.split(';')[0].toUpperCase()]={value:line.slice(p+1),params};
    }
    if(props)stats.invalid++;
    const changes=new Map();
    for(const [key,event] of incoming){
      if(event.STATUS?.value.trim().toUpperCase()==='CANCELLED'){stats.cancelled++;continue}
      if(event.RRULE||event.RDATE){stats.recurring++;continue}
      const name=(event.SUMMARY?.value||'').replace(/\\n/gi,' ').replace(/\\([\\;,])/g,'$1').trim().slice(0,80);
      const stamp=event.DUE||event.DTSTART;
      const dt=stamp&&parseStamp(stamp);
      if(!name||!dt||!Number.isFinite(dt.getTime())){stats.invalid++;continue}
      const date=iso(dt),time=pad(dt.getHours())+':'+pad(dt.getMinutes());
      const uid=typeof key==='string'?key:name+date+time+'|'+(event['RECURRENCE-ID']?.value||'');
      const old=existing.get(uid);
      if(old&&old.name===name&&old.date===date&&old.time===time){stats.unchanged++;continue}
      if(changes.has(uid))stats.duplicates++;
      changes.set(uid,{name,date,time,uid,done:!!old?.done});
    }
    return {...stats,changes:Array.from(changes.values()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports=fromICS;
  else root.readCampusCalendar=fromICS;
})(globalThis);
