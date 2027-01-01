/* Falkenbach R7: private work account, administered solely through server-authorized RPC. */
(function(){
'use strict';
let data=null, busy=false, period='all', personFilter='', year=Number(today().slice(0,4)), generation=0, retry=null, settlementPerson='', settlementKind='payout', selectedLines=new Map();
const panelId='workAccounts12Panel', uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowed=()=>ready080&&admin(), hours=q=>num(q/4), money=c=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(c/100), who=p=>people().find(x=>x.id===p)?.name||'Unbekannt';
const kinds={payout:'Auszahlung',rent:'Stallmietverrechnung',quota:'Jahreskontingent'};
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{dateStyle:'medium'});
const dateValid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>='1900-01-01'&&d<=today();
function people(){
 const names=new Map((data?.people||[]).map(p=>[p.id,{...p,current:true}]));
 for(const e of data?.entries||[])if(!names.has(e.profile))names.set(e.profile,{id:e.profile,name:e.person,current:false});
 return [...names.values()].sort((a,b)=>a.name.localeCompare(b.name,'de'));
}
function opts(items,selected='',blank='Bitte auswählen'){
 return '<option value="">'+esc(blank)+'</option>'+items.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===selected?'selected':'')+'>'+esc(x.name)+'</option>').join('');
}
const rateFor=p=>data.rates.find(r=>r.profile===p);
const quotaFor=(p,y)=>data.quotas.find(r=>r.profile===p&&r.year===y)?.quarters||0;
function usage(e){
 const u={used:0,quota:0,payout:0,rent:0,payoutCents:0,rentCents:0};
 for(const b of data.settlements)if(!b.cancelledAt)for(const l of b.lines)if(l.entry===e.id){u.used+=l.quarters;u[b.kind]+=l.quarters;if(b.kind!=='quota')u[b.kind+'Cents']+=l.cents;}
 u.open=e.cancelledAt?0:e.quarters-u.used;
 u.openCents=e.rateCents===null?null:Math.round((u.payout+u.rent+u.open)*e.rateCents/4)-u.payoutCents-u.rentCents;
 return u;
}
function total(es){
 const t={worked:0,open:0,unvalued:0,quota:0,payout:0,rent:0,openCents:0,payoutCents:0,rentCents:0};
 for(const e of es)if(!e.cancelledAt){const u=usage(e);t.worked+=e.quarters;t.open+=u.open;t.quota+=u.quota;t.payout+=u.payout;t.rent+=u.rent;t.payoutCents+=u.payoutCents;t.rentCents+=u.rentCents;if(u.openCents===null)t.unvalued+=u.open;else t.openCents+=u.openCents;}
 return t;
}
const filtered=()=>data.entries.filter(e=>(period==='all'||e.day.startsWith(period))&&(!personFilter||e.profile===personFilter));
function yearly(p,y){return total(data.entries.filter(e=>e.profile===p&&e.day.slice(0,4)===String(y)));}
function show(title,html){modal(title,'<div id="'+panelId+'">'+html+'</div>');}
function current(token){return allowed()&&token===generation&&!!$(panelId)&&$('modal').open;}
function err(msg){const el=$('waError');if(el){el.hidden=false;el.textContent=msg;}}
const errbox='<p id="waError" class="alert red" hidden></p>';
const submit=t=>'<button id="waSave" class="primary full">'+t+'</button>';
const back='<button class="full" onclick="workAccounts12.back()">Zurück</button>';
function button(t,action,cl='full'){return '<button class="'+cl+'" onclick="workAccounts12.'+action+'">'+t+'</button>';}
async function rpc(op,payload={}){
 if(!allowed())throw Error('Zugriff verweigert');
 const r=await db080.rpc('falk107_work_accounts',{p_stable:stable080,p_op:op,p_data:payload});
 if(r.error){const message=r.error.message||'';const expected=/^(Stundensatz|Ungültig|Jahreskontingent|Soll darf|Nicht genügend|Abrechnung|Arbeitsbuchung|Bewertung|Betrag hat|Neuere Geld|Zuerst aktive|Person nicht|Bereits storniert|Stornogrund|Buchungs-ID)/.test(message);throw Error(expected?message:'Arbeitsstundenkonto nicht verfügbar. Bitte Verbindung und Datenbankstand (SQL 12) prüfen.');}
 return r.data;
}
function safeResult(r){
 return r&&['people','rates','quotas','entries','settlements'].every(k=>Array.isArray(r[k]))&&r.entries.every(e=>uuid.test(e.id)&&Number.isInteger(e.quarters)&&e.quarters>0&&e.quarters<=96)&&r.settlements.every(b=>uuid.test(b.id)&&Object.hasOwn(kinds,b.kind)&&Array.isArray(b.lines)&&b.lines.every(l=>uuid.test(l.entry)&&Number.isInteger(l.quarters)&&Number.isInteger(l.cents)));
}
async function open(reset=true){
 if(!allowed()||busy)return;
 if(reset){period='all';personFilter='';year=Number(today().slice(0,4));}
 const token=++generation;data=null;show('Arbeitsstundenkonto','<p>Konten werden geladen …</p>');
 try{const r=await rpc('list');if(!current(token))return;if(!safeResult(r))throw Error('Ungültige Serverantwort.');data=r;draw();}
 catch(e){if(current(token))show('Arbeitsstundenkonto','<p class="alert red">'+esc(e.message)+'</p>'+button('Erneut laden','open(false)'));}
}
function stat(t){
 return '<div class="alert green"><b>'+hours(t.worked)+' geleistete Std. · '+hours(t.open)+' offene Punkte</b><div>Offenes bewertetes Guthaben: <b>'+money(t.openCents)+'</b></div>'+
 (t.unvalued?'<div>'+hours(t.unvalued)+' offene Std. noch ohne Stundensatz</div>':'')+
 '<small>Ausgezahlt: '+hours(t.payout)+' Std. / '+money(t.payoutCents)+' · Miete: '+hours(t.rent)+' Std. / '+money(t.rentCents)+' · Kontingent: '+hours(t.quota)+' Std.</small></div>';
}
function draw(){
 if(!allowed()||!data)return;
 const ps=people(), es=filtered(), tp=total(es);
 const years=[...new Set([String(year),today().slice(0,4),...data.entries.map(e=>e.day.slice(0,4)),...data.quotas.map(q=>String(q.year))])].sort().reverse();
 const months=[...new Set([today().slice(0,7),...data.entries.map(e=>e.day.slice(0,7))])].sort().reverse();
 const option=(v,label)=>'<option value="'+esc(v)+'" '+(period===v?'selected':'')+'>'+esc(label)+'</option>';
 let html='<p class="muted">Nur Verwaltung · 1 Punkt = 1 Arbeitsstunde</p>'+button('+ Arbeitsstunden buchen','addForm()','primary full')+button('Auszahlung / Mietverrechnung / Kontingent','settleForm()')+
 '<label>Arbeitszeitraum</label><select onchange="workAccounts12.filter(this.value,null)">'+option('all','Gesamter Zeitraum')+
 '<optgroup label="Jahre">'+years.map(y=>option(y,y)).join('')+'</optgroup><optgroup label="Monate">'+months.map(m=>option(m,new Date(m+'-01T12:00:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'}))).join('')+'</optgroup></select>'+
 '<label>Person</label><select onchange="workAccounts12.filter(null,this.value)">'+opts(ps,personFilter,'Alle Personen')+'</select>'+stat(tp)+
 '<h3>Personenkonten und Jahreskontingent</h3><label>Kontingentjahr (unabhängig vom Arbeitszeitraum)</label><input type="number" min="1900" max="9999" step="1" value="'+year+'" onchange="workAccounts12.setYear(this.value)">';
 for(const p of ps.filter(p=>!personFilter||p.id===personFilter)){
  const r=rateFor(p.id), target=quotaFor(p.id,year), y=yearly(p.id,year), t=total(es.filter(e=>e.profile===p.id));
  const index=ps.indexOf(p);
  html+='<div class="alert neutral"><div class="row"><b class="grow">'+esc(p.name)+'</b><b>'+hours(t.open)+' P. offen</b></div>'+
   '<small>'+hours(t.worked)+' Std. geleistet · '+money(t.openCents)+' bewertet offen'+(t.unvalued?' · '+hours(t.unvalued)+' Std. unbewertet':'')+'</small>'+
   '<p>Standard: '+(r?money(r.cents)+' / Std. · '+(r.kind==='helper'?'Helfer':'Fachkraft'):'noch nicht festgelegt')+'</p>'+
   '<p><b>'+year+': '+hours(y.quota)+' / '+hours(target)+' Std. als Kontingent angerechnet</b>'+(target?' · '+hours(Math.max(0,target-y.quota))+' Std. fehlen':' · kein Kontingent eingerichtet')+'<br><small>'+hours(y.worked)+' Std. insgesamt im Jahr geleistet</small></p>'+
   '<div class="row">'+(p.current?button('Stundensatz','rateForm('+index+')','mini'):'')+button('Jahres-Soll','quotaForm('+index+')','mini')+'</div></div>';
 }
 if(!ps.length)html+='<p>Bitte zuerst Einsteller oder Helfer als Benutzer anlegen.</p>';
 html+='<h3>Arbeitsbuchungen</h3>';
 for(const e of es){
  const u=usage(e);html+='<div class="alert neutral"><small>'+esc(dateLabel(e.day))+' · '+esc(who(e.profile))+'</small><div class="row"><b class="grow">'+esc(e.task)+'</b><b>'+hours(e.quarters)+' Std.</b></div>'+
   '<p>'+ (e.rateCents===null?'Ohne Stundensatz':money(e.rateCents)+' / Std. · '+(e.rateKind==='helper'?'Helfer':'Fachkraft'))+'</p>'+
   (e.cancelledAt?'<p>Storniert · '+esc(e.cancelReason)+'</p>':'<p>'+hours(u.open)+' P. offen'+(u.openCents!==null?' · '+money(u.openCents):'')+'<br><small>'+hours(u.quota)+' Kontingent · '+hours(u.payout)+' ausgezahlt · '+hours(u.rent)+' Miete</small></p>'+
   '<div class="row">'+(e.rateCents===null?button('Stundensatz festlegen',"valueForm('"+e.id+"')",'mini'):'')+(u.used===0?button('Stornieren',"cancelForm('work','"+e.id+"')",'mini'):'')+'</div>')+'</div>';
 }
 if(!es.length)html+='<p>Keine Arbeitsbuchungen im Zeitraum.</p>';
 html+='<h3>Abrechnungen</h3><p class="muted">Alle Abrechnungsdaten der ausgewählten Person, unabhängig vom Arbeitszeitraum.</p>';
 for(const b of data.settlements.filter(b=>!personFilter||b.profile===personFilter)){
  const q=b.lines.reduce((a,l)=>a+l.quarters,0),c=b.lines.reduce((a,l)=>a+l.cents,0);
  html+='<div class="alert neutral"><small>'+esc(dateLabel(b.day))+' · '+esc(who(b.profile))+'</small><div class="row"><b class="grow">'+kinds[b.kind]+'</b><b>'+hours(q)+' Std.'+(b.kind!=='quota'?' · '+money(c):'')+'</b></div><p>'+esc(b.reference)+'</p>'+
    '<details><summary>Einzelne Arbeitsbuchungen</summary>'+b.lines.map(l=>{const e=data.entries.find(x=>x.id===l.entry);return '<p>'+esc(e?dateLabel(e.day)+' · '+e.task:'Arbeitsbuchung')+' · '+hours(l.quarters)+' Std.'+(b.kind!=='quota'?' · '+money(l.cents):'')+'</p>';}).join('')+'</details>'+ (b.cancelledAt?'<p>Storniert · '+esc(b.cancelReason)+'</p>':button('Abrechnung stornieren',"cancelForm('settlement','"+b.id+"')",'mini'))+'</div>';
 }
 if(!data.settlements.some(b=>!personFilter||b.profile===personFilter))html+='<p>Noch keine Abrechnungen.</p>';
 show('Arbeitsstundenkonto',html+button('Aktualisieren','open(false)'));
}
function filter(p,u){if(!allowed()||busy||!data)return;if(p!==null)period=p;if(u!==null)personFilter=u;draw();}
function setYear(v){if(!allowed()||busy||!data)return;const y=Number(v);if(Number.isInteger(y)&&y>=1900&&y<=9999)year=y;draw();}
function rateFields(r=null,optional=true){
 return '<label>Tätigkeitsart</label><select id="waKind" onchange="workAccounts12.rateLimit()">'+(optional?'<option value="" '+(!r?'selected':'')+'>Noch nicht bewerten</option>':'')+
 '<option value="helper" '+(r?.kind==='helper'?'selected':'')+'>Helfer (bis 15 €/Std.)</option><option value="specialist" '+(r?.kind==='specialist'?'selected':'')+'>Fachkraft (bis 20 €/Std.)</option></select>'+
 '<label>Stundensatz in EUR</label><input id="waRate" type="number" inputmode="decimal" min="0.01" step="0.01" max="'+(r?.kind==='specialist'?20:15)+'" value="'+(r?r.cents/100:'')+'" '+(optional&&!r?'disabled':'required')+'><p class="muted">Bereits bewertete Stunden behalten ihren Satz.</p>';
}
function rateLimit(){
 const kind=$('waKind').value,field=$('waRate');field.disabled=!kind;field.required=!!kind;field.max=kind==='specialist'?'20':'15';if(!kind)field.value='';
}
function readRate(optional=true){
 const k=$('waKind').value;if(!k&&optional)return {rateKind:null,rateCents:null};
 const raw=String($('waRate').value),v=Number(raw),c=Math.round(v*100);
 if(!['helper','specialist'].includes(k)||!/^\d+(\.\d{1,2})?$/.test(raw)||!Number.isFinite(v)||c<1||c>(k==='helper'?1500:2000)){err('Bitte gültigen Stundensatz für die Tätigkeitsart eingeben.');return null;}
 return {rateKind:k,rateCents:c};
}
function addForm(){
 if(!allowed()||busy||!data)return;
 const ps=people().filter(p=>p.current),selected=ps.some(p=>p.id===personFilter)?personFilter:'';
 if(!ps.length)return toast('Zuerst einen Einsteller oder Helfer anlegen.');
 show('Arbeitsstunden buchen','<form onsubmit="workAccounts12.add(event)"><label>Person</label><select id="waPerson" required onchange="workAccounts12.defaultRate()">'+opts(ps,selected)+'</select>'+
 '<label>Arbeitstag</label><input id="waDay" type="date" min="1900-01-01" max="'+today()+'" value="'+today()+'" required>'+
 '<label>Arbeitsstunden / Punkte</label><input id="waHours" type="number" min="0.25" max="24" step="0.25" value="1" required>'+
 '<label>Tätigkeit</label><textarea id="waTask" required maxlength="250"></textarea><div id="waRateFields">'+rateFields(rateFor(selected))+'</div>'+errbox+submit('Stunden buchen')+'</form>'+back);
}
function defaultRate(){if(allowed()&&!busy&&data)$('waRateFields').innerHTML=rateFields(rateFor($('waPerson').value));}
function qValue(v,max=96){const q=Number(v)*4;return Number.isInteger(q)&&q>=0&&q<=max?q:null;}
async function mutate(op,payload,{keepPerson=null,makeId=false}={}){
 if(!allowed()||busy)return;
 const token=generation,key=op+JSON.stringify(payload);
 if(makeId){if(!retry||retry.key!==key)retry={key,id:crypto.randomUUID()};payload={id:retry.id,...payload};}
 busy=true;const save=$('waSave');if(save)save.disabled=true;
 try{const r=await rpc(op,payload);if(r?.ok!==true)throw Error('Buchung nicht bestätigt.');retry=null;busy=false;
  if(current(token)){if(keepPerson!==null){personFilter=keepPerson;period='all';}await open(false);toast('Gespeichert');}}
 catch(e){if(current(token))err(e.message+' Bei unklarer Verbindung dieselbe Buchung erneut versuchen oder Verlauf aktualisieren.');}
 finally{busy=false;if(save)save.disabled=false;}
}
async function add(e){
 e.preventDefault();if(!allowed()||busy||!data)return;
 const profile=$('waPerson').value,day=$('waDay').value,q=qValue($('waHours').value),task=$('waTask').value.trim(),r=readRate();
 if(!r)return;
 if(!data.people.some(p=>p.id===profile)||!dateValid(day)||!q||!task||task.length>250)return err('Person, Datum, Dauer und Tätigkeit prüfen.');
 await mutate('add',{profile,day,quarters:q,task,...r},{keepPerson:profile,makeId:true});
}
function rateForm(i){
 if(!allowed()||busy||!data)return;const p=people()[i];if(!p?.current)return;
 show('Stundensatz · '+p.name,'<form onsubmit="workAccounts12.saveRate(event,'+i+')">'+rateFields(rateFor(p.id))+'<p>Dieser Vorschlag gilt für neue Arbeitsbuchungen; eine abweichende Tätigkeitsart kann je Buchung gewählt werden.</p>'+errbox+submit('Standard speichern')+'</form>'+back);
}
async function saveRate(e,i){e.preventDefault();if(!allowed()||busy||!data)return;const p=people()[i],r=readRate();if(p?.current&&r)await mutate('rate',{profile:p.id,...r});}
function valueForm(id){
 if(!allowed()||busy||!data||!uuid.test(id))return;const entry=data.entries.find(e=>e.id===id&&!e.cancelledAt&&e.rateCents===null);if(!entry)return;
 show('Stundensatz festlegen','<p>'+esc(who(entry.profile))+' · '+esc(entry.task)+' · '+hours(entry.quarters)+' Std.</p><form onsubmit="workAccounts12.saveValue(event,\''+id+'\')">'+rateFields(rateFor(entry.profile),false)+errbox+submit('Bewertung festschreiben')+'</form>'+back);rateLimit();
}
async function saveValue(e,id){e.preventDefault();if(!allowed()||busy||!data)return;const r=readRate(false);if(r&&data.entries.some(x=>x.id===id))await mutate('value',{id,...r});}
function quotaForm(i){
 if(!allowed()||busy||!data)return;const p=people()[i];if(!p)return;
 show('Jahreskontingent · '+p.name,'<form onsubmit="workAccounts12.saveQuota(event,'+i+')"><label>Jahr</label><input id="waYear" value="'+year+'" type="number" min="1900" max="9999" required onchange="workAccounts12.quotaDefault('+i+')"><label>Zu leistende Arbeitsstunden</label><input id="waQuota" value="'+quotaFor(p.id,year)/4+'" type="number" min="0" max="8784" step="0.25" required><p class="muted">0 = kein Soll. Du entscheidest bei der Abrechnung, welche Stunden auf das Soll entfallen.</p>'+errbox+submit('Jahres-Soll speichern')+'</form>'+back);
}
function quotaDefault(i){if(!allowed()||busy||!data)return;const p=people()[i];if(p)$('waQuota').value=quotaFor(p.id,Number($('waYear').value))/4;}
async function saveQuota(e,i){
 e.preventDefault();if(!allowed()||busy||!data)return;
 const p=people()[i],y=Number($('waYear').value),q=qValue($('waQuota').value,35136);
 if(!p||!Number.isInteger(y)||y<1900||y>9999||q===null||q<yearly(p.id,y).quota)return err('Jahr oder Soll prüfen. Das bereits erfüllte Kontingent darf nicht unterschritten werden.');
 year=y;await mutate('quota',{profile:p.id,year:y,quarters:q});
}
function settleForm(){
 if(!allowed()||busy||!data)return;settlementPerson=personFilter;settlementKind='payout';selectedLines=new Map();
 show('Stunden abrechnen','<form onsubmit="workAccounts12.settle(event)"><label>Person</label><select id="waSettlePerson" required onchange="workAccounts12.settlePerson(this.value)">'+opts(people(),personFilter)+'</select>'+
 '<label>Verwendung</label><select id="waSettleKind" onchange="workAccounts12.settleKind(this.value)"><option value="payout">Auszahlung dokumentieren</option><option value="rent">Mit Stallmiete verrechnen</option><option value="quota">Auf Jahreskontingent anrechnen</option></select>'+
 '<label>Abrechnungsdatum</label><input id="waSettleDay" type="date" required min="1900-01-01" max="'+today()+'" value="'+today()+'">'+
 '<label>Vermerk / Bezug</label><input id="waReference" maxlength="250" required placeholder="z. B. Stallmiete Januar">'+
 '<div id="waLines"></div><div id="waPreview"></div>'+errbox+submit('Abrechnung erfassen')+'</form>'+back);
 drawLines();
}
function settlePerson(p){if(!allowed()||busy||!data)return;settlementPerson=p;selectedLines=new Map();drawLines();}
function settleKind(k){if(!allowed()||busy||!data||!Object.hasOwn(kinds,k))return;settlementKind=k;selectedLines=new Map();drawLines();}
function candidates(){
 return data.entries.filter(e=>e.profile===settlementPerson&&!e.cancelledAt&&usage(e).open>0&&(settlementKind==='quota'||e.rateCents!==null));
}
function drawLines(){
 if(!allowed()||!data)return;const entries=candidates();
 let h='<h3>Offene Arbeitsbuchungen</h3><p class="muted">Wähle die Buchungen und die abzurechnenden Stunden. Teilbeträge sind möglich.</p>';
 if(settlementKind==='quota')h+='<p class="muted">Nur Arbeitsjahre mit aktivem Soll können angerechnet werden. Das Soll darf nicht überschritten werden.</p>';
 else if(entries.length)h+='<button type="button" class="full" onclick="workAccounts12.selectAll()">Alle offenen bewerteten Stunden übernehmen</button>';
 for(const e of entries){const u=usage(e);h+='<div class="alert neutral"><b>'+esc(e.task)+'</b><small> · '+esc(dateLabel(e.day))+'</small><div>'+hours(u.open)+' Std. offen'+(e.rateCents!==null?' · '+money(e.rateCents)+' / Std.':'')+'</div>'+
 '<label>Davon abrechnen (Std.)</label><input type="number" min="0" max="'+u.open/4+'" step="0.25" value="'+(selectedLines.get(e.id)||0)/4+'" oninput="workAccounts12.selectLine(\''+e.id+'\',this.value)" aria-label="'+esc(e.task)+'"></div>';}
 if(!entries.length)h+='<p>Keine geeigneten offenen Buchungen. Für Auszahlung/Miete ggf. zuerst Stundensatz festlegen.</p>';
 $('waLines').innerHTML=h;preview();
}
function selectAll(){if(!allowed()||busy||!data||settlementKind==='quota')return;selectedLines=new Map(candidates().map(e=>[e.id,usage(e).open]));drawLines();}
function selectLine(id,v){if(!allowed()||busy||!data)return;const e=candidates().find(e=>e.id===id);if(!e)return;const q=qValue(v,usage(e).open);selectedLines.set(id,q===null?-1:q);preview();}
function settlementPayload(){
 const lines=[];let totalC=0,totalQ=0,valid=true;const quotaByYear=new Map();
 for(const e of candidates()){const q=selectedLines.get(e.id)||0,u=usage(e);if(q<0||q>u.open){valid=false;continue;}if(!q)continue;
  const y=Number(e.day.slice(0,4)),c=settlementKind==='quota'?0:Math.round((u.payout+u.rent+q)*e.rateCents/4)-u.payoutCents-u.rentCents;
  if(c<0)valid=false;
  lines.push({entry:e.id,quarters:q,cents:c});totalQ+=q;totalC+=c;
  if(settlementKind==='quota'){quotaByYear.set(y,(quotaByYear.get(y)||0)+q);}
 }
 for(const [y,q] of quotaByYear)if(q+yearly(settlementPerson,y).quota>quotaFor(settlementPerson,y))valid=false;
 return {lines,totalC,totalQ,valid};
}
function preview(){
 const p=settlementPayload();$('waPreview').innerHTML='<div class="alert '+(p.valid?'green':'red')+'"><b>'+hours(p.totalQ)+' Stunden</b>'+(settlementKind!=='quota'?' · '+money(p.totalC):' · ohne Auszahlung')+(p.valid?'':'<p>Auswahl oder Jahreskontingent prüfen.</p>')+'</div><p class="muted">Es wird nur ein Abrechnungsvermerk gespeichert. Keine Bankzahlung und keine automatische Änderung der Stallmiete.</p>';
}
async function settle(e){
 e.preventDefault();if(!allowed()||busy||!data)return;
 const day=$('waSettleDay').value,reference=$('waReference').value.trim(),p=settlementPayload();
 if(!p.valid||!p.totalQ||!settlementPerson||!dateValid(day)||!reference||reference.length>250||p.lines.some(l=>data.entries.find(x=>x.id===l.entry).day>day))return err('Bitte Auswahl, Datum, Bezug und offenes Kontingent prüfen.');
 if(!confirm(kinds[settlementKind]+' für '+who(settlementPerson)+': '+hours(p.totalQ)+' Std. '+(settlementKind==='quota'?'ohne Auszahlung':money(p.totalC))+' dokumentieren?'))return;
 await mutate('settle',{profile:settlementPerson,kind:settlementKind,day,reference,lines:p.lines},{keepPerson:settlementPerson,makeId:true});
}
function cancelForm(type,id){
 if(!allowed()||busy||!data||!uuid.test(id))return;
 const b=type==='work'?data.entries.find(e=>e.id===id):data.settlements.find(e=>e.id===id);
 if(!b||b.cancelledAt||type==='work'&&usage(b).used)return;
 show('Stornierung','<p>Der Eintrag bleibt in der Historie. '+(type==='settlement'?'Stunden werden wieder freigegeben. Eine bereits tatsächlich durchgeführte Geldzahlung wird dadurch nicht rückgängig gemacht.':'Geleistete Stunden werden korrigiert.')+'</p><form onsubmit="workAccounts12.cancel(event,\''+type+'\',\''+id+'\')"><label>Grund</label><textarea id="waReason" required maxlength="250"></textarea>'+errbox+submit('Storno bestätigen')+'</form>'+back);
}
async function cancel(e,type,id){e.preventDefault();if(!allowed()||busy||!data)return;const reason=$('waReason').value.trim();if(!reason||reason.length>250)return err('Stornogrund eingeben.');await mutate(type==='work'?'cancel':'cancelSettlement',{id,reason});}
function backToList(){if(allowed()&&!busy&&data)draw();}
window.workAccounts12={open,filter,setYear,addForm,defaultRate,rateLimit,add,rateForm,saveRate,valueForm,saveValue,quotaForm,quotaDefault,saveQuota,settleForm,settlePerson,settleKind,selectAll,selectLine,settle,cancelForm,cancel,back:backToList};
})();
