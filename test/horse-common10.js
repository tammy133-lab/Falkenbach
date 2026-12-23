"use strict";
const photoOK10=v=>typeof v==='string'&&v.length<=400000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
async function compressProfile10(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15000000)throw Error('JPEG, PNG oder WebP bis 15 MB auswählen');
 let img=null,url=null;
 try{
  if(typeof createImageBitmap==='function'){try{img=await createImageBitmap(file)}catch{}}
  if(!img){url=URL.createObjectURL(file);img=await new Promise((resolve,reject)=>{let x=new Image();x.onload=()=>resolve(x);x.onerror=()=>reject(Error('Foto konnte nicht gelesen werden'));x.src=url})}
  const width=img.naturalWidth||img.width,height=img.naturalHeight||img.height;
  if(!(width>0&&height>0))throw Error('Ungültige Bildgröße');
  const c=document.createElement('canvas'),scale=Math.min(1,320/Math.max(width,height));c.width=Math.max(1,Math.round(width*scale));c.height=Math.max(1,Math.round(height*scale));const ctx=c.getContext('2d');if(!ctx)throw Error('Bildverarbeitung nicht verfügbar');ctx.drawImage(img,0,0,c.width,c.height);let v=c.toDataURL('image/jpeg',.76);if(!photoOK10(v))throw Error('Foto konnte nicht komprimiert werden');return v
 }finally{if(img&&typeof img.close==='function')img.close();if(url)URL.revokeObjectURL(url)}
}
function horseDue10(d){const events=Array.isArray(d.events)?d.events:[], result=events.filter(e=>e.planned&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)).map(e=>({...e}));for(const [cat,it] of Object.entries(d.intervals||{})){if(!Number.isInteger(it.days)||it.days<=0||result.some(e=>e.category===cat))continue;let last=events.filter(e=>e.category===cat&&!e.planned&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)).sort((a,b)=>b.date.localeCompare(a.date))[0];if(!last)continue;let dt=new Date(last.date+'T12:00:00Z');dt.setUTCDate(dt.getUTCDate()+it.days);if(!Number.isFinite(+dt))continue;result.push({id:'interval-'+cat,category:cat,date:dt.toISOString().slice(0,10),description:'Wiederholungsintervall',planned:true,derived:true})}return result.sort((a,b)=>a.date.localeCompare(b.date))}

// Separate read-only projection from the authorized horse-file RPC; never persisted in medical data.
function horseCalendarAppointments10(items){
 if(!Array.isArray(items))return null;
 return items.filter(x=>x&&x.status==='yes'&&typeof x.title==='string'&&typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)).map(x=>({date:x.date,title:x.title,category:typeof x.category==='string'&&x.category.length<=100?x.category:'Sonstiges'})).sort((a,b)=>a.date.localeCompare(b.date));
}
