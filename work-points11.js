/* Falkenbach R6: administrator-only private work ledger. Never use shared state or local storage. */
(function(){
'use strict';
let data=null, busy=false, period='all', personFilter='', retry=null, generation=0;
const panelId='workPoints11Panel';
const allowed=()=>ready080 && admin();
const fmtPoints=q=>num(q/4);
const prettyDay=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{dateStyle:'medium'});
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function personOptions(people,selected='',blank='Bitte auswählen'){
 return '<option value="">'+esc(blank)+'</option>'+people.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?'selected':'')+'>'+esc(p.name)+'</option>').join('');
}
function summarize(people,entries,selectedPeriod='all',selectedPerson=''){
 const match=e=>(selectedPeriod==='all'||e.day.startsWith(selectedPeriod))&&(!selectedPerson||e.profile===selectedPerson);
 const subset=entries.filter(match), names=new Map(people.map(p=>[p.id,p.name]));
 const totals=new Map([...names.keys()].map(id=>[id,0]));
 for(const e of entries)if(!names.has(e.profile))names.set(e.profile,e.person);
 for(const e of subset)if(!e.cancelledAt)totals.set(e.profile,(totals.get(e.profile)||0)+e.quarters);
 const rows=[...names].filter(([id])=>!selectedPerson||id===selectedPerson).map(([id,name])=>({id,name,quarters:totals.get(id)||0})).sort((a,b)=>a.name.localeCompare(b.name,'de'));
 return {rows,entries:subset,total:rows.reduce((n,x)=>n+x.quarters,0)};
}
async function rpc(op,payload={}){
 if(!allowed())throw Error('Zugriff verweigert');
 const r=await db080.rpc('falk106_work_points',{p_stable:stable080,p_op:op,p_data:payload});
 if(r.error)throw Error('Arbeitspunkte konnten nicht gespeichert oder geladen werden. Bitte Datenbankstand (SQL 11) und Verbindung prüfen.');
 return r.data;
}
function current(token){return allowed() && token===generation && !!$(panelId) && $('modal').open;}
function show(title,body){modal(title,'<div id="'+panelId+'">'+body+'</div>');}
function listMarkup(){
 const {people,entries}=data;
 const summary=summarize(people,entries,period,personFilter);
 const allNames=new Map(people.map(p=>[p.id,p.name]));for(const e of entries)if(!allNames.has(e.profile))allNames.set(e.profile,e.person);
 const years=[...new Set([today().slice(0,4),...entries.map(e=>e.day.slice(0,4))])].sort().reverse();
 const months=[...new Set([today().slice(0,7),...entries.map(e=>e.day.slice(0,7))])].sort().reverse();
 const option=(v,label)=>'<option value="'+esc(v)+'" '+(period===v?'selected':'')+'>'+esc(label)+'</option>';
 return '<p class="muted">Nur Verwaltung · 1 Punkt = 1 Stunde</p>'+
  '<button class="primary full" onclick="workPoints11.addForm()" '+(!people.length?'disabled':'')+'>+ Arbeitsstunden zuordnen</button>'+
  (!people.length?'<p class="muted">Bitte zuerst Einsteller oder Helfer als Benutzer anlegen.</p>':'')+
  '<label>Zeitraum</label><select onchange="workPoints11.filter(this.value,null)">'+option('all','Gesamter Zeitraum')+
  '<optgroup label="Jahre">'+years.map(y=>option(y,y)).join('')+'</optgroup><optgroup label="Monate">'+months.map(m=>option(m,new Date(m+'-01T12:00:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'}))).join('')+'</optgroup></select>'+
  '<label>Person</label><select onchange="workPoints11.filter(null,this.value)">'+personOptions([...allNames].map(([id,name])=>({id,name})),personFilter,'Alle Personen')+'</select>'+
  '<div class="alert green"><b>Gesamt: '+fmtPoints(summary.total)+' Punkte</b><div>'+fmtPoints(summary.total)+' Arbeitsstunden</div></div>'+
  '<h3>Übersicht je Person</h3>'+ (summary.rows.length?summary.rows.map(r=>'<div class="row alert neutral"><div class="grow">'+esc(r.name)+'</div><b>'+fmtPoints(r.quarters)+' P.</b></div>').join(''):'<p class="muted">Noch keine Personen.</p>')+
  '<h3>Buchungsverlauf</h3>'+ (summary.entries.length?summary.entries.map(e=>'<div class="alert neutral"><small>'+esc(prettyDay(e.day))+' · '+esc(allNames.get(e.profile)||e.person)+'</small><div class="row"><div class="grow"><b>'+esc(e.task)+'</b></div><b>'+fmtPoints(e.quarters)+' P.</b></div>'+
  (e.cancelledAt?'<p class="muted">Storniert · '+esc(e.cancelReason)+'<br><small>'+esc(fmt(e.cancelledAt))+'</small></p>':'<button class="mini" onclick="workPoints11.cancelForm(\''+e.id+'\')">Stornieren</button>')+'</div>').join(''):'<p class="muted">Keine Buchungen in diesem Zeitraum.</p>')+
  '<button class="full" onclick="workPoints11.open(false)">Aktualisieren</button>';
}
function draw(){if(allowed() && data)show('Arbeitspunkte',listMarkup());}
async function open(reset=true){
 if(!allowed()||busy)return;
 if(reset){period='all';personFilter='';}
 const token=++generation;data=null;
 show('Arbeitspunkte','<p>Arbeitspunkte werden geladen …</p>');
 try{
  const result=await rpc('list');
  if(!current(token))return;
  if(!Array.isArray(result?.people)||!Array.isArray(result?.entries)||result.entries.some(e=>!uuidPattern.test(e.id)||!Number.isInteger(e.quarters)||e.quarters<1||e.quarters>96))throw Error('Ungültige Serverantwort.');
  data=result;
  draw();
 }catch(e){if(current(token))show('Arbeitspunkte','<p class="alert red">'+esc(e.message)+'</p><button class="full" onclick="workPoints11.open(false)">Erneut laden</button>');}
}
function filter(p,u){if(!allowed()||busy||!data)return;if(p!==null)period=p;if(u!==null)personFilter=u;draw();}
function addForm(){
 if(!allowed()||!data?.people.length||busy)return;
 const chosen=data.people.some(p=>p.id===personFilter)?personFilter:'';
 show('Arbeitsstunden zuordnen','<form onsubmit="workPoints11.add(event)"><label>Person</label><select id="wpPerson" required>'+personOptions(data.people,chosen)+'</select>'+
  '<label>Arbeitstag</label><input id="wpDay" type="date" required min="1900-01-01" max="'+esc(today())+'" value="'+esc(today())+'">'+
  '<label>Arbeitsstunden / Punkte</label><input id="wpHours" type="number" inputmode="decimal" min="0.25" max="24" step="0.25" required value="1">'+
  '<p class="muted">0,25 = 15 Minuten · 0,5 = 30 Minuten · 1 = 1 Stunde</p>'+
  '<label>Tätigkeit</label><textarea id="wpTask" required maxlength="250" placeholder="z. B. Weidezaun repariert"></textarea>'+
  '<p id="wpError" class="alert red" hidden></p><button id="wpSave" class="primary full">Punkte buchen</button></form><button class="full" onclick="workPoints11.back()">Zurück</button>');
}
function error(msg){const el=$('wpError');if(el){el.hidden=false;el.textContent=msg;}}
async function mutate(op,payload){
 if(!allowed()||busy)return;
 const token=generation;busy=true;const save=$('wpSave');if(save)save.disabled=true;
 try{
  const result=await rpc(op,payload);if(result?.ok!==true)throw Error('Buchung nicht bestätigt.');
  retry=null;busy=false;
  if(current(token)){if(op==='add'){personFilter=payload.profile;period='all';}await open(false);toast(op==='add'?'Arbeitspunkte gebucht':'Buchung storniert');}
 }catch(e){if(current(token))error(e.message+' Bitte bei unklarer Verbindung dieselbe Buchung erneut versuchen oder zuerst den Verlauf aktualisieren.');}
 finally{busy=false;if(save)save.disabled=false;}
}
async function add(e){
 e.preventDefault();if(!allowed()||busy||!data)return;
 const profile=$('wpPerson').value,day=$('wpDay').value,hours=Number($('wpHours').value),quarters=hours*4,task=$('wpTask').value.trim();
 if(!data.people.some(p=>p.id===profile)||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day>today()||day<'1900-01-01'||!Number.isInteger(quarters)||quarters<1||quarters>96||!task||task.length>250)return error('Bitte Person, Datum, Arbeitsstunden und Tätigkeit prüfen.');
 const payload={profile,day,quarters,task},key=JSON.stringify(payload);
 if(!retry||retry.key!==key)retry={key,id:crypto.randomUUID()};
 await mutate('add',{id:retry.id,...payload});
}
function cancelForm(id){
 if(!allowed()||busy||!data)return;
 const entry=data.entries.find(e=>e.id===id&&!e.cancelledAt);if(!entry||!uuidPattern.test(id))return;
 show('Buchung stornieren','<p><b>'+esc(entry.person)+' · '+fmtPoints(entry.quarters)+' Punkte</b><br>'+esc(prettyDay(entry.day))+' · '+esc(entry.task)+'</p><p>Die Punkte werden abgezogen; der Eintrag bleibt in der Historie erhalten.</p><form onsubmit="workPoints11.cancel(event,\''+id+'\')"><label>Stornogrund</label><textarea id="wpReason" required maxlength="250"></textarea><p id="wpError" class="alert red" hidden></p><button id="wpSave" class="primary full">Storno bestätigen</button></form><button class="full" onclick="workPoints11.back()">Zurück</button>');
}
async function cancel(e,id){
 e.preventDefault();if(!allowed()||busy||!data?.entries.some(x=>x.id===id&&!x.cancelledAt))return;
 const reason=$('wpReason').value.trim();if(!reason||reason.length>250)return error('Bitte Stornogrund eingeben.');
 await mutate('cancel',{id,reason});
}
function back(){if(!allowed()||busy)return;draw();}
window.workPoints11={open,filter,addForm,add,cancelForm,cancel,back};
})();
