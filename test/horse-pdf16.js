/* Local, multi-page PDF export. No data leaves this browser. */
(function(root){
'use strict';
const W=1240,H=1754,M=88,B=H-105;
const enc=new TextEncoder();
const tr=v=>v==null?'':String(v);
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(tr(v))?v.split('-').reverse().join('.'):tr(v);
const bytes=s=>enc.encode(s);
function assemble(images){
 if(!images.length)throw Error('Keine PDF-Seiten');
 let parts=[],offsets=[0],pos=0;
 function add(s){let b=typeof s==='string'?bytes(s):s;parts.push(b);pos+=b.byteLength}
 function obj(n,content){offsets[n]=pos;add(n+' 0 obj\n');for(let c of content)add(c);add('\nendobj\n')}
 add('%PDF-1.4\n%');add(new Uint8Array([0xe2,0xe3,0xcf,0xd3,10]));
 obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);
 obj(2,['<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']);
 images.forEach((img,i)=>{
  const pg=3+i*3,im=pg+1,ct=pg+2,body='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
  obj(pg,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+im+' 0 R >> >> /Contents '+ct+' 0 R >>']);
  obj(im,['<< /Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.byteLength+' >>\nstream\n',img,'\nendstream']);
  obj(ct,['<< /Length '+bytes(body).byteLength+' >>\nstream\n',body,'endstream']);
 });
 let xref=pos;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}
function collect(file,includeCost){
 if(file?.owner!==true||!file.data||typeof file.name!=='string')throw Error('Nur Hauptbesitzer darf PDF exportieren');
 const d=file.data, costs=includeCost===true&&file.costAccess===true;
 const lines=[], head=t=>lines.push({kind:'head',text:t}), row=t=>lines.push({kind:'row',text:tr(t)});
 head('Stammdaten');row('Pferd: '+file.name);if(file.number)row('Betriebsnummer: '+file.number);
 for(let k of Object.keys(d.profile||{}).sort())if(!['cost','costs'].includes(k)&&d.profile[k]!=null&&d.profile[k]!=='')row(k+': '+(/datum$/i.test(k)?date(d.profile[k]):tr(d.profile[k])));
 head('Gewichtsverlauf');
 const weights=Array.isArray(d.weights)?[...d.weights]:[];
 weights.sort((a,b)=>tr(a.date).localeCompare(tr(b.date)));
 if(!weights.length)row('Keine erfassten Messungen.');
 for(let w of weights)row((w.precision==='month'&&/^\d{4}-\d{2}/.test(tr(w.date))?w.date.slice(5,7)+'.'+w.date.slice(0,4):date(w.date))+'  ·  '+tr(w.kg).replace('.',',')+' kg');
 const events=Array.isArray(d.events)?[...d.events]:[];
 const categories=[...new Set([...(Array.isArray(d.categories)?d.categories.map(c=>c.name):[]),...events.map(e=>e.category),...Object.keys(d.intervals||{})].filter(x=>typeof x==='string'&&x))];
 head('Historie');
 if(!events.some(e=>!e.planned))row('Keine abgeschlossenen Einträge erfasst.');
 for(let cat of categories){
  let history=events.filter(e=>e.category===cat&&!e.planned).sort((a,b)=>tr(a.date).localeCompare(tr(b.date)));
  if(!history.length)continue;
  head(cat);
  for(let e of history)row(date(e.date)+'  ·  '+tr(e.description)+(costs&&e.cost!==''&&e.cost!=null?'  ·  '+tr(e.cost).replace('.',',')+' €':''));
 }
 head('Geplante Termine und Erinnerungen');
 const due=typeof horseDue10==='function'?horseDue10(d):events.filter(e=>e.planned);
 const linked=Array.isArray(file.calendarAppointments)?file.calendarAppointments.filter(e=>e?.status==='yes'&&typeof e.title==='string'):[];
 const terms=[...due.map(e=>({date:e.date,text:tr(e.category)+' · '+(e.derived?'Berechnete Fälligkeit':tr(e.description))+(costs&&e.cost!==''&&e.cost!=null?' · '+tr(e.cost).replace('.',',')+' €':'')})),...linked.map(e=>({date:e.date,text:tr(e.category)+' · '+e.title+' (Kalender)'}))].sort((a,b)=>tr(a.date).localeCompare(tr(b.date)));
 if(!terms.length)row('Keine geplanten Termine oder Fälligkeiten erfasst.');
 for(const e of terms)row(date(e.date)+'  ·  '+e.text);
 if(!Array.isArray(file.calendarAppointments))row('Kalenderverknüpfung nicht bestätigt; ausschließlich Akteneinträge enthalten.');
 if(costs){head('Kostenübersicht');let total=0,sums={};for(const e of events)if(!e.planned&&e.cost!==''&&e.cost!=null&&Number.isFinite(Number(e.cost))){const y=tr(e.date).slice(0,7);sums[y]=(sums[y]||0)+Number(e.cost);total+=Number(e.cost)}const euro=n=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';for(const k of Object.keys(sums).sort())row(k+'  ·  '+euro(sums[k]));row('Summe dokumentierter abgeschlossener Einträge: '+euro(total))}
 return lines;
}
async function pdf(file,includeCost,isActive=()=>true){
 const lines=collect(file,includeCost), pages=[];
 const c=document.createElement('canvas');c.width=W;c.height=H;
 const ctx=c.getContext('2d',{alpha:false});if(!ctx)throw Error('PDF-Ausgabe nicht verfügbar');
 let y=0,pagenum=0;
 const active=()=>{if(!isActive())throw Error('Export abgebrochen')};
 function begin(){
  pagenum++;ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#103d2e';ctx.fillRect(0,0,W,136);
  ctx.font='bold 34px Arial,sans-serif';ctx.fillStyle='#fff';ctx.fillText('Stall Falkenbach · Pferdeakte',M,57);
  ctx.font='24px Arial,sans-serif';ctx.fillText(file.name.slice(0,95),M,99,W-2*M);y=163;
 }
 async function finish(){
  active();ctx.strokeStyle='#c9d6cb';ctx.beginPath();ctx.moveTo(M,H-80);ctx.lineTo(W-M,H-80);ctx.stroke();ctx.fillStyle='#42554a';ctx.font='20px Arial,sans-serif';ctx.fillText('Privater Export · Seite '+pagenum,M,H-44);
  let img=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PDF-Seite konnte nicht erzeugt werden')),'image/jpeg',.92));
  pages.push(new Uint8Array(await img.arrayBuffer()));active();
 }
 function wrap(value,size,bold=false){
  ctx.font=(bold?'bold ':'')+size+'px Arial,sans-serif';
  let all=[];for(let paragraph of tr(value).replace(/\r\n?/g,'\n').split('\n')){
   let line='';for(let word of paragraph.split(/\s+/)){
    if(!word)continue;
    if(ctx.measureText(line+(line?' ':'')+word).width<=W-2*M){line+=(line?' ':'')+word;continue}
    if(line){all.push(line);line=''}
    for(const ch of word){if(ctx.measureText(line+ch).width>W-2*M&&line){all.push(line);line=''}line+=ch}
   }all.push(line);
  }return all;
 }
 async function write(text,kind){
  const heading=kind==='head',size=heading?31:26,step=heading?43:38;
  const lines=wrap(text,size,heading);if(heading&&y+step*(lines.length+1)>B){await finish();begin()}
  if(heading)y+=12;
  for(const line of lines){active();if(y+step>B){await finish();begin()}ctx.font=(heading?'bold ':'')+size+'px Arial,sans-serif';ctx.fillStyle=heading?'#174b35':'#1d2922';ctx.fillText(line,M,y+size);y+=step}
  y+=heading?6:5;
 }
 begin();
 try{
  await write('Stand: '+new Date().toLocaleDateString('de-DE'),'row');
  if(typeof file.data.photo==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(file.data.photo)){
   try{const img=new Image();img.src=file.data.photo;await img.decode();active();let scale=Math.min(1,270/img.width,270/img.height);ctx.drawImage(img,M,y,img.width*scale,img.height*scale);y+=img.height*scale+14}catch{active();await write('Das gespeicherte Pferdefoto konnte nicht dargestellt werden.','row')}
  }
  for(const line of lines)await write(line.text,line.kind);
  await finish();active();return assemble(pages);
 }finally{c.width=1;c.height=1}
}
root.horsePdf16=Object.freeze({pdf,collect});
})(window);
