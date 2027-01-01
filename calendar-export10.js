/* Explicit one-time calendar export; no subscription or automatic synchronization. */
(function(root){'use strict';
const esc=v=>String(v??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
function fold(line){let out='',n=0;for(const c of line){const bytes=new TextEncoder().encode(c).length;if(n+bytes>75){out+='\r\n ';n=1;}out+=c;n+=bytes;}return out;}
function build(e,now=new Date()){
 if(!e||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)||!e.id||!e.title)throw Error('Ungültiger Termin');
 const d=new Date(e.date+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==e.date)throw Error('Ungültiges Datum');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Falkenbach//Stallkalender//DE','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+esc(e.id)+'@stall-falkenbach','DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),'DTSTART:'+e.date.replace(/-/g,'')+'T'+e.time.replace(':','')+'00','SUMMARY:'+esc(e.title),'DESCRIPTION:'+esc(e.text),'END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
}
function download(e){const url=URL.createObjectURL(new Blob([build(e)],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Falkenbach-Termin.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
// KAL-019 – own, server-confirmed duty entries. No data mutation.
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const timeOK=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const keyOK=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}\|[a-zA-Z0-9_-]{1,120}$/.test(k)&&dateOK(k.split('|')[0]);
function rangeOK(start,end,onlyKey){
 if(!dateOK(start)||!dateOK(end)||start>end||Date.parse(end)-Date.parse(start)>30*86400000||onlyKey&&(!keyOK(onlyKey)||onlyKey.split('|')[0]!==start||start!==end))throw Error('Ungültiger Exportzeitraum');
}
function selected(k,start,end,onlyKey){return keyOK(k)&&k.split('|')[0]>=start&&k.split('|')[0]<=end&&(!onlyKey||k===onlyKey);}
function dutyItem(k,feed,from,to){
 const [date,id]=k.split('|');
 if(!feed||typeof feed.name!=='string'||!feed.name.trim()||!timeOK(from)||!timeOK(to)||from===to)throw Error('Dienstzeit fehlt oder ist ungültig. Bitte Verwaltung prüfen lassen.');
 return {id:'duty-'+k,date,time:from,endTime:to,title:'Stalldienst – '+feed.name,text:'Stall Falkenbach · Eigener Stalldienst (Einmalexport)'};
}
function adminDuties(state,actor,start,end,onlyKey=''){
 rangeOK(start,end,onlyKey);
 if(typeof actor!=='string'||!actor||!state?.shifts||!Array.isArray(state.cfg?.feedings))throw Error('Keine bestätigten Stalldaten');
 return Object.entries(state.shifts).filter(([k,v])=>v?.user===actor&&selected(k,start,end,onlyKey)).map(([k])=>{const f=state.cfg.feedings.find(a=>a.id===k.split('|')[1]);return dutyItem(k,f,f?.from,f?.to)});
}
// KAL-019: administrator can read every future assigned duty from the
// confirmed full stall state; member projections remain limited to 31 days.
function adminDutiesAll(state,actor,start){
 if(!dateOK(start)||typeof actor!=='string'||!actor||!state?.shifts||!Array.isArray(state.cfg?.feedings))throw Error('Keine bestätigten Stalldaten');
 return Object.entries(state.shifts).filter(([k,v])=>v?.user===actor&&keyOK(k)&&k.split('|')[0]>=start).map(([k])=>{const f=state.cfg.feedings.find(a=>a.id===k.split('|')[1]);return dutyItem(k,f,f?.from,f?.to)});
}
function dutyRanges20(start,end){
 if(!dateOK(start)||!dateOK(end)||start>end||Date.parse(end)-Date.parse(start)>365*86400000)throw Error('Bitte einen Exportzeitraum von höchstens 366 Tagen wählen.');
 const ranges=[],iso=t=>new Date(t).toISOString().slice(0,10),last=Date.parse(end),day=86400000;
 for(let a=Date.parse(start);a<=last;a+=31*day)ranges.push([iso(a),iso(Math.min(a+30*day,last))]);
 return ranges;
}
function memberDuties(projection,start,end,onlyKey=''){
 rangeOK(start,end,onlyKey);
 if(!projection?.ok||projection.start!==start||!Array.isArray(projection.duties)||!Array.isArray(projection.feedings))throw Error('Keine bestätigten Stalldaten');
 return projection.duties.filter(d=>d?.status==='Mein Dienst'&&selected(d.key,start,end,onlyKey)&&d.date===d.key.split('|')[0]).map(d=>{const f=projection.feedings.find(a=>a.id===d.key.split('|')[1]);return dutyItem(d.key,f,timeOK(d.from)?d.from:f?.from,timeOK(d.to)?d.to:f?.to)});
}
const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
const dt=(d,t)=>d.replace(/-/g,'')+'T'+t.replace(':','')+'00';
function buildDuties(events,now=new Date()){
 if(!Array.isArray(events)||!events.length)throw Error('Keine eigenen Dienste im gewählten Zeitraum');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Falkenbach//Stallkalender//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Stall Falkenbach','X-WR-TIMEZONE:Europe/Berlin',
 'BEGIN:VTIMEZONE','TZID:Europe/Berlin','BEGIN:DAYLIGHT','DTSTART:19960331T020000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU','TZOFFSETFROM:+0100','TZOFFSETTO:+0200','TZNAME:CEST','END:DAYLIGHT',
 'BEGIN:STANDARD','DTSTART:19961027T030000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU','TZOFFSETFROM:+0200','TZOFFSETTO:+0100','TZNAME:CET','END:STANDARD','END:VTIMEZONE'];
 const seen=new Set();
 for(const e of [...events].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))){
  if(!e||!dateOK(e.date)||!timeOK(e.time)||!timeOK(e.endTime)||e.time===e.endTime||!e.id||!e.title)throw Error('Ungültiger Stalldienst');
  if(seen.has(e.id))continue;seen.add(e.id);
  const endDate=e.endTime<e.time?new Date(Date.parse(e.date+'T00:00:00Z')+86400000).toISOString().slice(0,10):e.date;
  lines.push('BEGIN:VEVENT','UID:'+esc(e.id)+'@stall-falkenbach','DTSTAMP:'+stamp(now),'DTSTART;TZID=Europe/Berlin:'+dt(e.date,e.time),'DTEND;TZID=Europe/Berlin:'+dt(endDate,e.endTime),'SUMMARY:'+esc(e.title),'DESCRIPTION:'+esc(e.text),'END:VEVENT');
 }
 lines.push('END:VCALENDAR');return lines.map(fold).join('\r\n')+'\r\n';
}
function downloadDuties(events){
 const url=URL.createObjectURL(new Blob([buildDuties(events)],{type:'text/calendar;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='Falkenbach-Stalldienste.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const api={buildVersion:'R7.6.2.1',build,download,adminDuties,adminDutiesAll,dutyRanges20,memberDuties,buildDuties,downloadDuties};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.calendarExport10=api;
})(globalThis);
