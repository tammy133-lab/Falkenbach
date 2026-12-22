/* Confirmed, in-memory calendar projection. Separate RPC, never incorporated into stall JSON. */
(function(root){
'use strict';
const adminMode=!!document.getElementById('demoShell');
const labels={self:'Nur für mich',person:'Einzelne Personen',group:'Gruppe',horse:'Pferdebesitzer',all:'Gesamter Stall'};
const states={yes:'Angenommen',maybe:'Offen',no:'Abgelehnt'};
const idOK=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(v);
let data=null,generation=0,pending=false,loading=false,error='Kalender wird geladen …',last=0;
const active=()=>!document.hidden&&(adminMode?!!(typeof ready080!=='undefined'&&ready080&&admin()&&!$('demoShell').hidden):!!(typeof current3!=='undefined'&&current3&&token&&!logoutPending));
const call=(op,p_data={})=>adminMode?accessRpc090('falk105_calendar_admin',{p_op:op,p_data}):rpc('falk105_calendar_member',{p_token:token,p_op:op,p_data});
const repaint=()=>{if(active()&&view==='calendar'&&!$('modal').open)(adminMode?render:renderPage)()};
function clear(){generation++;data=null;loading=false;last=0;error='Kalender wird geladen …';}
async function refresh(force=false,paint=true){
 if(!active()||loading||(!force&&Date.now()-last<25000))return;
 let gen=generation;loading=true;
 try{const x=await call('list');if(gen!==generation||!active())return;
 if(!x||!Array.isArray(x.events)||!Array.isArray(x.people)||!Array.isArray(x.horses)||!Array.isArray(x.groups))throw Error('Kalenderantwort ungültig');
 data={...x,events:x.events.filter(e=>idOK(e.id)&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&Array.isArray(e.mine)&&Array.isArray(e.recipients))};error='';}
 catch{if(gen===generation){data=null;error='Neue Kalenderfunktionen nicht bestätigt. SQL 08 / Verbindung prüfen.'}}
 finally{if(gen===generation){last=Date.now();loading=false;if(paint)repaint();}}
}
const quoted=x=>JSON.stringify(String(x));
const action=(t,js,cls='mini')=>'<button type="button" class="'+cls+'" onclick="'+esc(js)+'">'+esc(t)+'</button>';
function eventCard(e){
 let out='<div class="alert neutral"><small>'+esc(labels[e.scope]||e.scope)+' · '+esc(e.type)+'</small><h3>'+esc(e.title)+'</h3><p>'+esc(e.date)+' · '+esc(e.time)+' Uhr</p><p>'+esc(e.text)+'</p>';
 if(e.deadline)out+='<small>Rückmeldefrist: '+esc(e.deadline)+'</small>';
 for(const m of e.mine){
 const who=m.horse?(m.horseName||'Pferd')+' · '+(m.primary?'Hauptbesitzer':'Mitbesitzer'):'Meine Rückmeldung';
 out+='<div class="calendar-response10"><b>'+esc(who)+'</b><p>'+esc(states[m.answer]||'Offen')+(m.horse?' · Pferdestatus: '+esc(states[m.status]||'Offen'):'')+(!m.required&&m.horse?' · Keine weitere Rückmeldung erforderlich':'')+'</p><div class="row wrap">';
 for(const [v,t] of Object.entries(states))out+=action(t,'calendar10.respond('+quoted(e.id)+','+quoted(m.horse)+','+quoted(v)+')','mini '+(m.answer===v?'primary':''));
 out+='</div></div>';
 }
 if(e.creator){
 out+='<details><summary>Rückmeldungen der Empfänger ('+e.recipients.filter(x=>x.required).length+' offen)</summary>';
 for(const r of e.recipients)out+='<p>'+esc(r.name||'Unbekannt')+(r.horse?' · '+esc(r.horseName)+' ('+(r.primary?'Hauptbesitzer':'Mitbesitzer')+')':'')+' · '+esc(states[r.answer])+(r.horse?' · Pferd: '+esc(states[r.status]):'')+(!r.required&&r.horse?' · keine Pflicht':'')+'</p>';
 out+='</details><div class="row wrap">'+action('Bearbeiten','calendar10.form('+quoted(e.id)+')')+action('Termin absagen','calendar10.cancel('+quoted(e.id)+')')+'</div>';
 }
 if(e.response==='yes')out+=action('Einmalig als ICS exportieren','calendar10.exportOne('+quoted(e.id)+')');
 return out+'</div>';
}
const events=()=>data?.events||[];
function day(d,detail=false){return events().filter(e=>e.date===d&&e.calendarVisible).map(e=>detail?eventCard(e):'<div class="calextra event" title="'+esc(e.title)+'">'+esc(e.title)+'</div>').join('');}
function list(){
 return box('Termine & Einladungen',(data?.canCreate?action('+ Termin erstellen','calendar10.form()','primary full'):'')+
 (data?action('Privaten Kalender abonnieren','calendar10.feedForm()','full'):'')+
 (error?'<p role="status">'+esc(error)+'</p>'+action('Erneut laden','calendar10.refresh(true)','full'):'')+
 (events().map(eventCard).join('')||(!error?'<p>Keine Termine vorhanden.</p>':'')));
}
function form(id){
 if(!data||!active())return;
 const event=id?events().find(x=>x.id===id&&x.creator):null;if(id&&!event||!id&&!data.canCreate)return;
 const e=event||{type:'Stallgemeinschaft',title:'',date:today(),time:'17:00',text:'',deadline:'',scope:'self'};
 modal(event?'Termin bearbeiten':'Neuer Termin', '<form id="calForm10"><label>Terminart<select name="type">'+['Stallgemeinschaft','Hufschmied','Tierarzt','Pferdewaage','Arbeitseinsatz','Reitlehrer / Ausbilder','Sonstiges'].map(t=>'<option '+(t===e.type?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label><label>Titel<input name="title" required maxlength="200" value="'+esc(e.title)+'"></label><div class="grid"><label>Datum<input name="date" type="date" required value="'+esc(e.date)+'"></label><label>Uhrzeit<input name="time" type="time" required value="'+esc(e.time)+'"></label></div>'+
 (event?'<p>Empfängerkreis: '+esc(labels[e.scope])+' (bleibt erhalten)</p>':'<label>Empfängerkreis<select name="scope" id="calScope10">'+Object.entries(labels).map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label><div id="calTargets10"></div>')+
 '<label>Beschreibung<textarea name="text" maxlength="4000" rows="3">'+esc(e.text)+'</textarea></label><label>Rückmeldefrist (optional)<input name="deadline" type="date" value="'+esc(e.deadline||'')+'"></label><p id="calError10" role="status"></p><button class="primary full">Termin speichern</button></form>');
 const f=$('calForm10');
 const targets=()=>{const v=$('calScope10').value,items=v==='person'?data.people:v==='horse'?data.horses:v==='group'?data.groups.map(g=>({id:g,name:g})):[];let str='';
 if(v==='horse')str='<p>Nur aktuelle Haupt- und Mitbesitzer der ausgewählten Pferde werden eingeladen.</p>';
 if(['person','horse','group'].includes(v))str+=items.length?items.map(x=>'<label class="check"><input name="target" type="'+(v==='group'?'radio':'checkbox')+'" value="'+esc(x.id)+'"> '+esc(x.name)+'</label>').join(''):'<p>Keine berechtigten Empfänger.</p>';
 $('calTargets10').innerHTML=str;};
 if(!event){$('calScope10').onchange=targets;targets();}
 f.onsubmit=async ev=>{ev.preventDefault();const fd=new FormData(f),payload=Object.fromEntries(fd);payload.targets=fd.getAll('target');delete payload.target;
 if(!event&&['person','horse','group'].includes(payload.scope)&&!payload.targets.length){$('calError10').textContent='Bitte Empfänger auswählen.';return;}
 if(event)Object.assign(payload,{id:event.id,revision:event.revision});
 await mutate(event?'edit':'create',payload,$('calError10'),f);
 };
}
async function mutate(op,payload,notice,formEl){
 if(pending||!active())return;pending=true;const gen=generation;if(formEl)formEl.querySelector('button').disabled=true;
 try{const r=await call(op,payload);if(!r?.ok)throw Error('Nicht bestätigt');if(gen!==generation||!active())return;
 closeModal();clear();await refresh(true);toast('Gespeichert.');
 }catch(e){if(gen===generation&&active()){if(notice&&notice.isConnected)notice.textContent='Nicht gespeichert oder Bestätigung fehlt. '+e.message;else toast('Nicht bestätigt. Bitte aktualisieren.');}}
 finally{pending=false;if(formEl?.isConnected)formEl.querySelector('button').disabled=false;}
}
async function respond(id,horse,response){const e=events().find(x=>x.id===id);if(!e?.mine.some(x=>x.horse===horse)||!states[response])return;await mutate('respond',{id,horse,response});}
async function cancel(id){const e=events().find(x=>x.id===id&&x.creator);if(e&&confirm('Termin für alle Empfänger absagen? Pferdeakteneinträge bleiben erhalten.'))await mutate('cancel',{id,revision:e.revision});}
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
root.calendar10={refresh,clear,day,list,form,respond,cancel,exportOne,feedForm,feedCreate:()=>feedAction('feedCreate'),feedRevoke:()=>feedAction('feedRevoke')};
document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();if($('modal')?.open)closeModal();if(adminMode&&view==='calendar'&&$('app'))$('app').replaceChildren();}else if(active())refresh(true)});
setInterval(()=>{if(active()&&view==='calendar'&&!$('modal').open)refresh()},30000);
})(window);
