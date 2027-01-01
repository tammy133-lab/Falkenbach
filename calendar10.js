/* Confirmed, in-memory calendar projection. Separate RPC, never incorporated into stall JSON. */
(function(root){
'use strict';
const adminMode=!!document.getElementById('demoShell');
const labels={self:'Nur für mich',person:'Einzelne Personen',group:'Gruppe',owners:'Pferdebesitzer',horse:'Frühere Pferdeeinladung',all:'Gesamter Stall'};
const types=['Stallgemeinschaft','Gewicht','Impfungen','Tierarzt','Hufpflege','Schmied','Zahnarzt','Osteopathie','Training','Fütterung','Medikamente','Krankheit / Verletzung','Sonstiges','Arbeitseinsatz','Veranstaltung','Reitlehrer / Ausbilder'];
const states={yes:'Angenommen',maybe:'Offen',no:'Abgelehnt'};
const idOK=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(v);
let data=null,generation=0,pending=false,loading=false,error='Kalender wird geladen …',last=0;
// KAL-018: UI-only expansion preferences, never stored or sent to the server.
const openedCards18=new Map();
const active=()=>!document.hidden&&(adminMode?!!(typeof ready080!=='undefined'&&ready080&&admin()&&!$('demoShell').hidden):!!(typeof current3!=='undefined'&&current3&&token&&!logoutPending));
const call=(op,p_data={})=>adminMode?accessRpc090('falk105_calendar_admin',{p_op:op,p_data}):rpc('falk105_calendar_member',{p_token:token,p_op:op,p_data});
// The member home also contains the live invitation list. Update that list in
// place so unrelated open panels and the rest of the start page stay intact.
const calendarView=()=>view==='calendar'||view==='home';
const repaint=()=>{
 if(!active()||!calendarView())return;
 if(view==='home'){
  const target=$('calendarList10');
  if(target)target.innerHTML=list(true);
 }else if(!$('modal').open)(adminMode?render:renderPage)();
};
function clear(){generation++;data=null;loading=false;last=0;error='Kalender wird geladen …';openedCards18.clear();}
async function refresh(force=false,paint=true){
 if(!active()||loading||(!force&&Date.now()-last<25000))return false;
 let gen=generation;loading=true;
 try{const x=await call('list');if(gen!==generation||!active())return false;
 if(!x||!Array.isArray(x.events)||!Array.isArray(x.people)||!Array.isArray(x.horses)||!Array.isArray(x.groups))throw Error('Kalenderantwort ungültig');
 let received14=[],receivedError14=false;if(adminMode){try{const v=await accessRpc090('falk108_admin_calendar_received',{});if(!Array.isArray(v))throw Error('Ungültige Terminfreigabe');received14=v.filter(e=>e&&typeof e.date==='string'&&typeof e.description==='string');}catch{receivedError14=true}}if(gen!==generation||!active())return false;
 data={...x,received14,receivedError14,events:x.events.filter(e=>idOK(e.id)&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&Array.isArray(e.mine)&&Array.isArray(e.recipients))};error='';const compactIds=new Set(data.events.filter(canFold20).map(e=>e.id));for(const key of openedCards18.keys())if(key!=='history'&&!key.startsWith('legacy:')&&!compactIds.has(key.slice(key.indexOf(':')+1)))openedCards18.delete(key);return true;}
 catch{if(gen===generation){data=null;error='Kalenderdaten nicht bestätigt. Verbindung / SQL 08 und 09 prüfen.'}return false;}
 finally{if(gen===generation){last=Date.now();loading=false;if(paint)repaint();}}
}
const quoted=x=>JSON.stringify(String(x));
const action=(t,js,cls='mini')=>'<button type="button" class="'+cls+'" onclick="'+esc(js)+'">'+esc(t)+'</button>';
const decided18=v=>v==='yes'||v==='no';
const valid18=v=>decided18(v)||v==='maybe';
const compactLabel18=v=>({yes:'Zugesagt',no:'Abgesagt',maybe:'Offen'})[v];
function ownPending20(e){return e.mine.some(m=>!m||m.required!==false||!valid18(m.answer)||(m.horse&&!valid18(m.status)));}
function ownDecision20(e){return e.mine.some(m=>m&&(decided18(m.answer)||(m.horse&&decided18(m.status))));}
function creatorPending20(e){return e.creator&&e.recipients.some(r=>!r||r.required!==false);}
function canFold20(e){
 // A required own response must always stay visible. A creator's other recipients
 // are not their own response obligation; their count remains in the summary.
 return !ownPending20(e)&&(ownDecision20(e)||e.creator||e.mine.length>0);
}
function defaultClosed20(e){
 return canFold20(e)&&(ownDecision20(e)||e.creator&&e.scope!=='self'&&e.recipients.length>0&&!creatorPending20(e));
}
function statusTag20(text,tone='neutral'){return '<span class="cal18-status cal18-'+tone+'">'+esc(text)+'</span>';}
function statusSummary18(e){
 let out='',horse=e.mine.filter(m=>m.horse),personal=e.mine.find(m=>!m.horse);
 if(personal&&decided18(personal.answer))out+=statusTag20(compactLabel18(personal.answer),personal.answer);
 if(horse.length){
  const count=v=>horse.filter(m=>m.status===v).length;
  out+=statusTag20('Pferde: '+[['yes','zugesagt'],['no','abgesagt'],['maybe','offen']].filter(([v])=>count(v)).map(([v,t])=>count(v)+' '+t).join(' · '));
  const distinct=horse.filter(m=>decided18(m.answer)&&m.answer!==m.status).length;
  if(distinct)out+=statusTag20(distinct+' eigene Pferdeantwort'+(distinct===1?' weicht':'en weichen')+' ab');
 }
 if(personal&&!decided18(personal.answer)&&personal.required===false&&!horse.length)out+=statusTag20('Keine weitere Antwort nötig');
 if(e.creator&&e.scope!=='self'){
  const n=e.recipients.filter(r=>r?.required!==false).length;
  out+=statusTag20('Rückmeldungen: '+n+' offen',n?'neutral':'yes');
 }
 return out||statusTag20(e.creator?'Eigener Termin':'Keine weitere Antwort nötig');
}
function toggleCard18(summary){
 // Record the preference before the browser's native details toggle. No
 // preventDefault: Safari and keyboard activation work natively.
 const card=summary?.parentElement;
 if(!card||card.tagName!=='DETAILS'||!card.dataset.cal18Key)return;
 openedCards18.set(card.dataset.cal18Key,!card.open);
}
function foldCardStart20(e,key,status,defaultClosed){
 const open=openedCards18.has(key)?openedCards18.get(key):!defaultClosed;
 return '<details class="alert neutral cal18-card" data-cal18-key="'+esc(key)+'"'+(open?' open':'')+'><summary onclick="calendar10.toggleCard18(this)"><span class="cal18-head"><strong>'+esc(e.title)+'</strong><span class="cal18-date">'+esc(e.date)+' · '+esc(e.time)+' Uhr</span><span class="cal18-statuses">'+status+'</span></span></summary><div class="cal18-body">';
}
function legacyCard20(e,answer,body){
 if(!decided18(answer))return body;
 const key='legacy:'+e.id;
 // Preserve original actions and contents, but use the same compact component.
 const prefix='<div class="alert neutral">',suffix='</div>';
 if(!body.startsWith(prefix)||!body.endsWith(suffix))return body;
 return foldCardStart20(e,key,statusTag20(compactLabel18(answer),answer),true)+body.slice(prefix.length,-suffix.length)+'</div></details>';
}
function eventCard(e,where='list'){
 const key=where+':'+e.id,compact=canFold20(e);
 if(!compact)openedCards18.delete(key);
 let out=compact?foldCardStart20(e,key,statusSummary18(e),defaultClosed20(e))+'<small>'+esc(labels[e.scope]||e.scope)+' · '+esc(e.type)+'</small><p>'+esc(e.text)+'</p>':'<div class="alert neutral"><small>'+esc(labels[e.scope]||e.scope)+' · '+esc(e.type)+'</small><h3>'+esc(e.title)+'</h3><p>'+esc(e.date)+' · '+esc(e.time)+' Uhr</p><p>'+esc(e.text)+'</p>';
 if(e.scope==='self'&&e.creator&&Array.isArray(e.privateHorses)&&e.privateHorses.length)out+='<p><b>Zugeordnete Pferde:</b> '+e.privateHorses.map(h=>esc(h.name)).join(', ')+'</p>';
 if(e.deadline)out+='<small>Rückmeldefrist: '+esc(e.deadline)+'</small>';
 for(const m of e.mine){
 const who=m.horse?(m.horseName||'Pferd')+' · '+(m.primary?'Hauptbesitzer':'Mitbesitzer'):'Meine Rückmeldung';
 out+='<div class="calendar-response10"><b>'+esc(who)+'</b><p>'+esc(states[m.answer]||'Offen')+(m.horse?' · Pferdestatus: '+esc(states[m.status]||'Offen'):'')+(!m.required&&(m.horse||m.answer==='maybe')?' · Keine weitere Rückmeldung erforderlich':'')+'</p><div class="row wrap">';
 for(const [v,t] of Object.entries(states))out+=action(t,'calendar10.respond('+quoted(e.id)+','+quoted(m.horse)+','+quoted(v)+')','mini '+(m.answer===v?'primary':''));
 out+='</div></div>';
 }
 if(Array.isArray(data?.ownHorses)&&data.ownHorses.length&&e.scope!=='self'&&e.scope!=='horse'&&(e.creator||e.mine.some(m=>!m.horse)))out+=action('Eigene Pferde hinzufügen','calendar10.attachForm('+quoted(e.id)+')','mini full');
 if(e.creator&&e.scope!=='self'){
 out+='<details><summary>Rückmeldungen der Empfänger ('+e.recipients.filter(x=>x.required).length+' offen)</summary>';
 for(const r of e.recipients)out+='<p>'+esc(r.name||'Unbekannt')+(r.horse?' · '+esc(r.horseName)+' ('+(r.primary?'Hauptbesitzer':'Mitbesitzer')+')':'')+' · '+esc(states[r.answer])+(r.horse?' · Pferd: '+esc(states[r.status]):'')+(!r.required&&(r.horse||r.answer==='maybe')?' · keine Pflicht':'')+'</p>';
 out+='</details>';
 }
 if(e.creator){out+='<div class="row wrap">'+action('Bearbeiten','calendar10.form('+quoted(e.id)+')')+action('Termin absagen','calendar10.cancel('+quoted(e.id)+')')+'</div>';
 }
 if(adminMode&&(e.scope!=='self'||e.creator))out+=action('Termin endgültig löschen','calendar10.deletePermanent('+quoted(e.id)+')');
 if(e.response==='yes')out+=action('Einmalig als ICS exportieren','calendar10.exportOne('+quoted(e.id)+')');
 return out+(compact?'</div></details>':'</div>');
}
const events=()=>data?.events||[];
function day(d,detail=false){return events().filter(e=>e.date===d&&e.calendarVisible).map(e=>detail?eventCard(e,'day'):'<div class="calextra event" title="'+esc(e.title)+'">'+esc(e.title)+'</div>').join('');}
function receivedList14(){if(!adminMode||!data)return '';return '<details><summary>Persönlich freigegebene Pferdetermine ('+data.received14.length+')</summary>'+(data.receivedError14?'<p>Terminfreigaben nicht bestätigt. Bitte erneut laden.</p>':data.received14.map(e=>'<p>'+esc(e.date)+' · '+esc(e.horse||'')+(e.horse?' · ':'')+esc(e.description)+'</p>').join('')||'<p>Keine Termine freigegeben.</p>')+'</details>';}
function today20(){
 const key=!adminMode&&typeof current3!=='undefined'&&current3?.today?current3.today:typeof today==='function'?today():new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
 return key;
}
function addDays20(d,n){return new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);}
function list(homeView=false){
 const now=today20(),end=addDays20(now,6);
 const legacy=typeof legacyCalendarEvents20==='function'?legacyCalendarEvents20():[];
 const rows=[
  ...events().map(e=>({event:e,kind:'new',pending:ownPending20(e),declined:e.response==='no'&&!ownPending20(e)})),
  ...legacy.map(x=>({event:x.event,kind:'legacy',pending:x.required===true,declined:x.answer==='no'}))
 ].filter(x=>x.event&&typeof x.event.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.event.date));
 rows.sort((a,b)=>(a.event.date+' '+(a.event.time||'')).localeCompare(b.event.date+' '+(b.event.time||''))||String(a.event.id).localeCompare(String(b.event.id)));
 const draw=x=>x.kind==='new'?eventCard(x.event,homeView?'home':'list'):eventHtml(x.event);
 const errorHtml=error?'<p role="status">'+esc(error)+'</p>'+action('Erneut laden','calendar10.refresh(true)','full'):'';
 if(homeView){
  const current=rows.filter(x=>x.event.date>=now&&!x.declined);
  const pendingRows=current.filter(x=>x.pending),upcoming=current.filter(x=>!x.pending&&x.event.date<=end);
  return box('Termine',errorHtml+
   (pendingRows.length?'<h3>Offene Rückmeldungen ('+pendingRows.length+')</h3>'+pendingRows.map(draw).join(''):'')+
   (upcoming.length?'<h3>Nächste 7 Tage</h3>'+upcoming.map(draw).join(''):'')+
   (!pendingRows.length&&!upcoming.length&&!error?'<p class="muted">Keine offenen Rückmeldungen oder bevorstehenden Termine.</p>':'')+
   action('Zum Kalender',"switchView('calendar')",'full'));
 }
 const upcoming=rows.filter(x=>x.event.date>=now),past=rows.filter(x=>x.event.date<now);
 return box('Termine & Einladungen',(data?.canCreate?action('+ Termin erstellen','calendar10.form()','primary full'):'')+
 action('Meine Stalldienste exportieren','dutyExportForm20()','full')+errorHtml+
 upcoming.map(draw).join('')+
 (past.length?'<details class="panel cal20-history" data-cal18-key="history"'+(openedCards18.get('history')?' open':'')+'><summary onclick="calendar10.toggleCard18(this)">Vergangene Termine ('+past.length+')</summary>'+past.slice().reverse().map(draw).join('')+'</details>':'')+
 (!rows.length&&!error?'<p>Keine Termine vorhanden.</p>':'')+receivedList14());
}
function form(id){
 if(!data||!active())return;
 const event=id?events().find(x=>x.id===id&&x.creator):null;if(id&&!event||!id&&!data.canCreate)return;
 const e=event||{type:'Stallgemeinschaft',title:'',date:today(),time:'17:00',text:'',deadline:'',scope:'self'};
 const typeOptions=[...new Set([...types,...(Array.isArray(data.customCategories)?data.customCategories.filter(x=>typeof x==='string'&&x.length<=80):[]),e.type])];
 const freshScopes=Array.isArray(data.ownerPeople)?Object.entries(labels).filter(([v])=>v!=='horse'):Object.entries(labels).filter(([v])=>v!=='owners'&&v!=='horse');
 modal(event?'Termin bearbeiten':'Neuer Termin', '<form id="calForm10"><label>Terminart<select name="type">'+typeOptions.map(t=>'<option '+(t===e.type?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label><label>Titel<input name="title" required maxlength="200" value="'+esc(e.title)+'"></label><div class="grid"><label>Datum<input name="date" type="date" required value="'+esc(e.date)+'"></label><label>Uhrzeit<input name="time" type="time" required value="'+esc(e.time)+'"></label></div>'+
 (event?'<p>Empfängerkreis: '+esc(labels[e.scope])+' (bleibt erhalten)</p>':'<label>Empfängerkreis<select name="scope" id="calScope10">'+freshScopes.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label><div id="calTargets10"></div>')+
 ((!event||e.scope==='self')?'<div id="calOwnHorses10"></div>':'')+'<label>Beschreibung<textarea name="text" maxlength="4000" rows="3">'+esc(e.text)+'</textarea></label><label>Rückmeldefrist (optional)<input name="deadline" type="date" value="'+esc(e.deadline||'')+'"></label><p id="calError10" role="status"></p><button class="primary full">Termin speichern</button></form>');
 const f=$('calForm10');
 if(!event||e.scope==='self')$('calOwnHorses10').innerHTML=horsePicker(event?.privateHorses||[],'Bei „Nur für mich“ bleibt die Zuordnung privat. Bei Einladungen gilt die Auswahl als Zusage für diese Pferde.');
 const targets=()=>{const v=$('calScope10').value,items=v==='person'?data.people:v==='owners'?data.ownerPeople:v==='group'?data.groups.map(g=>({id:g,name:g})):[];let str='';
 if(v==='owners')str='<p>Wähle die Personen aus. Jede eingeladene Person ordnet ihre Pferde bei Bedarf selbst zu.</p>';
 if(['person','owners','group'].includes(v))str+=items.length?(v==='owners'?'<label class="check"><input type="checkbox" id="calAllOwners10"> Alle Pferdebesitzer auswählen</label>':'')+items.map(x=>'<label class="check"><input name="target" type="'+(v==='group'?'radio':'checkbox')+'" value="'+esc(x.id)+'"> '+esc(x.name)+'</label>').join(''):'<p>Keine berechtigten Empfänger.</p>';
 $('calTargets10').innerHTML=str;
 if(v==='owners'&&$('calAllOwners10')){const all=$('calAllOwners10');all.onchange=()=>{for(const cb of f.querySelectorAll('input[name="target"]'))cb.checked=all.checked;};for(const cb of f.querySelectorAll('input[name="target"]'))cb.onchange=()=>{all.checked=[...f.querySelectorAll('input[name="target"]')].every(x=>x.checked);};}
 };
 if(!event){$('calScope10').onchange=targets;targets();}
 f.onsubmit=async ev=>{ev.preventDefault();const fd=new FormData(f),payload=Object.fromEntries(fd);payload.targets=fd.getAll('target');delete payload.target;delete payload.horseId;
 if((!event||event.scope==='self')&&Array.isArray(data.ownHorses))payload.horseIds=fd.getAll('horseId');
 if(!event&&['person','owners','group'].includes(payload.scope)&&!payload.targets.length){$('calError10').textContent='Bitte Empfänger auswählen.';return;}
 if(event)Object.assign(payload,{id:event.id,revision:event.revision});
 await mutate(event?'edit':'create',payload,$('calError10'),f);
 };
}
function horsePicker(selected=[],hint='Wähle die Pferde, die teilnehmen sollen. Andere Besitzer wählen ihre Pferde selbst.'){
 if(!Array.isArray(data?.ownHorses))return '<p>Neue Pferdezuordnung benötigt SQL 09.</p>';
 const chosen=new Set(selected.map(h=>h.id)),items=data.ownHorses.filter(h=>idOK(h.id));
 return '<fieldset><legend>Eigene Pferde zuordnen (optional)</legend><p>'+esc(hint)+'</p>'+
 (items.length?items.map(h=>'<label class="check"><input name="horseId" type="checkbox" value="'+esc(h.id)+'" '+(chosen.has(h.id)?'checked':'')+'> '+esc(h.name)+'</label>').join(''):'<p>Keine eigenen oder mitbesessenen Pferde zugeordnet.</p>')+'</fieldset>';
}
function attachForm(id){
 const e=events().find(x=>x.id===id);if(!active()||!e||!data?.ownHorses?.length||['self','horse'].includes(e.scope)||!(e.creator||e.mine.some(m=>!m.horse)))return;
 modal('Eigene Pferde hinzufügen','<form id="calAttach10"><p>'+esc(e.title)+' · '+esc(e.date)+'</p>'+horsePicker([],'Ausgewählte Pferde zusagen. Bereits zugeordnete Pferde bleiben unverändert; eine Absage ist direkt am Pferd möglich.')+'<p id="calError10" role="status"></p><button class="primary full">Pferde zuordnen</button></form>');
 const f=$('calAttach10');f.onsubmit=async ev=>{ev.preventDefault();const ids=new FormData(f).getAll('horseId');if(!ids.length){$('calError10').textContent='Bitte mindestens ein Pferd auswählen.';return;}await mutate('attach',{id,revision:e.revision,horseIds:ids},$('calError10'),f);};
}
async function mutate(op,payload,notice,formEl){
 if(pending||!active())return;pending=true;const gen=generation;if(formEl)formEl.querySelector('button').disabled=true;
 try{const r=await (op==='deletePermanent'&&adminMode?accessRpc090('falk110_admin_delete_calendar',{p_id:payload.id,p_revision:payload.revision}):call(op,payload));if(!r?.ok)throw Error('Nicht bestätigt');if(gen!==generation||!active())return;
 closeModal();clear();const nextGen=generation;
 toast('Gespeichert – Anzeige wird aktualisiert …');
 const refreshed=await refresh(true);
 if(nextGen===generation&&active())toast(refreshed?'Gespeichert.':'Gespeichert, aber Anzeige konnte nicht aktualisiert werden. Bitte erneut laden.');
 }catch(e){if(gen===generation&&active()){if(notice&&notice.isConnected)notice.textContent='Nicht gespeichert oder Bestätigung fehlt. '+e.message;else toast('Nicht bestätigt. Bitte aktualisieren.');}}
 finally{pending=false;if(formEl?.isConnected)formEl.querySelector('button').disabled=false;}
}
async function respond(id,horse,response){const e=events().find(x=>x.id===id);if(!e?.mine.some(x=>x.horse===horse)||!states[response])return;await mutate('respond',{id,horse,response});}
async function cancel(id){const e=events().find(x=>x.id===id&&x.creator);if(e&&confirm('Termin für alle Empfänger absagen? Pferdeakteneinträge bleiben erhalten.'))await mutate('cancel',{id,revision:e.revision});}
async function deletePermanent(id){const e=events().find(x=>x.id===id);if(!adminMode||!active()||!e||(e.scope==='self'&&!e.creator))return;if(confirm('Termin „'+e.title+'“ am '+e.date+' endgültig für alle Empfänger löschen? Rückmeldungen werden ebenfalls entfernt. Unabhängige Pferdeakteneinträge bleiben erhalten.'))await mutate('deletePermanent',{id,revision:e.revision});}
function exportOne(id){const e=events().find(x=>x.id===id&&x.response==='yes');if(e&&active())calendarExport10.download(e);}
function feedForm(){if(!data||!active())return;modal('Privater Kalender', '<p>Kalenderabonnement: Nur zugesagte Termine und eigene fest übernommene Dienste. Änderungen werden vom Kalenderanbieter bei dessen nächstem Abruf übernommen. Den persönlichen Link vertraulich halten.</p><p>Die neue Adresse ersetzt eine bereits angelegte Adresse.</p><div id="calFeed10" role="status"></div>'+action('Neuen privaten Link erzeugen','calendar10.feedCreate()','primary full')+action('Abonnement-Link widerrufen','calendar10.feedRevoke()','full'));}
async function feedAction(op){if(pending||!active())return;if(!confirm(op==='feedCreate'?'Neuen geheimen Kalenderlink erzeugen? Ein bisheriger Link wird ungültig.':'Kalenderlink widerrufen?'))return;
 const gen=generation;pending=true;try{const r=await call(op);if(gen!==generation||!active()||!$('calFeed10'))return;const el=$('calFeed10');el.replaceChildren();if(op==='feedRevoke'){if(!r?.ok)throw Error();el.textContent='Link widerrufen.';return;}if(!/^[a-f0-9]{64}$/.test(r?.secret))throw Error();
 const base=adminMode?'https://brdwdnxxefphsoujusqe.supabase.co':BASE;
 const url=base+'/functions/v1/falkenbach-calendar?key='+r.secret;
 const input=document.createElement('input');input.readOnly=true;input.value=url;input.setAttribute('aria-label','Persönliche Kalenderadresse');el.append(input);
 const p=document.createElement('p');p.textContent='Adresse in der Kalender-App als Kalenderabonnement hinzufügen. Nur nach Installation des Kalenderdienstes abrufbar.';el.append(p);
 const b=document.createElement('button');b.textContent='Adresse kopieren';b.onclick=async()=>{try{await navigator.clipboard.writeText(url);toast('Adresse kopiert')}catch{input.select();toast('Adresse manuell kopieren')}};el.append(b);
 }catch{if(gen===generation&&$('calFeed10'))$('calFeed10').textContent='Keine Bestätigung. SQL 08 und Kalenderdienst prüfen.';}finally{pending=false;}}
root.calendar10={buildVersion:'R7.6.2.1',refresh,clear,day,list,toggleCard18,legacyCard20,form,attachForm,respond,cancel,deletePermanent,exportOne,feedForm,feedCreate:()=>feedAction('feedCreate'),feedRevoke:()=>feedAction('feedRevoke')};
document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();if($('modal')?.open)closeModal();if(adminMode&&view==='calendar'&&$('app'))$('app').replaceChildren();}else if(active())refresh(true)});
setInterval(()=>{if(active()&&calendarView()&&!$('modal').open&&!pending)refresh()},30000);
})(window);
