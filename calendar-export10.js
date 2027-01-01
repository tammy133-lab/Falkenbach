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
const api={build,download};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.calendarExport10=api;
})(globalThis);
