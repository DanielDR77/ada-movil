/* ADA v18.4 — catálogo de referencias, nunca una fuente clínica.
   Fuente preferente: tienda online de Mercadona. La API web no es un servicio público documentado.
   Los campos nutricionales no se importan de este listado. */
(function(root){
'use strict';
const BASE='https://tienda.mercadona.es/api/';
const SOURCE='https://tienda.mercadona.es/';
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const allowed=new Set(['Aceite, especias y salsas','Agua y refrescos','Aperitivos','Arroz, legumbres y pasta','Azúcar, caramelos y chocolate','Bodega','Cacao, café e infusiones','Carne','Cereales y galletas','Charcutería y quesos','Congelados','Conservas, caldos y cremas','Fruta y verdura','Huevos, leche y mantequilla','Marisco y pescado','Panadería y pastelería','Pizzas y platos preparados','Postres y yogures','Zumos'].map(norm));
const excluded=new Set(['Cuidado del cabello','Cuidado facial y corporal','Fitoterapia y parafarmacia','Limpieza y hogar','Maquillaje','Mascotas'].map(norm));
const validId=id=>/^\d{1,15}$/.test(String(id));
const clean=v=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,250):'';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function get(path, fetcher=fetch){
 const res=await fetcher(BASE+path,{cache:'no-store',signal:AbortSignal.timeout(30000)});
 if(!res.ok)throw Error('Fuente no disponible ('+res.status+'): '+path);
 const data=await res.json(); if(!data||typeof data!=='object')throw Error('Respuesta inesperada: '+path);
 return data;
}
function validate(raw){
 if(raw?.schema!=='ada-mercadona-catalog-v1'||!Array.isArray(raw.products)||raw.products.length>20000)throw Error('El archivo no tiene el formato de catálogo ADA.');
 if(raw.products.length && (!raw.fetchedAt||!Number.isFinite(Date.parse(raw.fetchedAt))))throw Error('Fecha de catálogo no válida.');
 const seen=new Set(),products=[];
 for(const p of raw.products){
   if(!validId(p.productId)||!clean(p.name)||!clean(p.category)||seen.has(String(p.productId)))throw Error('Ficha inválida o duplicada en el catálogo.');
   const productId=String(p.productId);seen.add(productId);
   products.push({productId,name:clean(p.name),category:clean(p.category),brand:clean(p.brand),ean:/^\d{8,14}$/.test(String(p.ean||''))?String(p.ean):'',source:'https://tienda.mercadona.es/api/products/'+productId+'/'});
 }
 return {schema:raw.schema,fetchedAt:raw.fetchedAt||null,provider:SOURCE,products,unknownCategories:Array.isArray(raw.unknownCategories)?raw.unknownCategories.map(clean).filter(Boolean):[],skippedCategories:Array.isArray(raw.skippedCategories)?raw.skippedCategories.map(clean).filter(Boolean):[],diff:raw.diff&&['added','removed','changed'].every(k=>Array.isArray(raw.diff[k])&&raw.diff[k].every(validId))?raw.diff:null};
}
function categoryPlan(tree){
 if(!Array.isArray(tree?.results)||!tree.results.length)throw Error('Árbol de categorías vacío o inesperado.');
 const jobs=[],unknown=[],skipped=[],seen=new Set();
 for(const top of tree.results){
   const t=clean(top.name),k=norm(t);if(!t||!Array.isArray(top.categories))throw Error('Categoría sin nombre o subcategorías.');
   if(excluded.has(k)){skipped.push(t);continue;}
   if(!allowed.has(k)&&k!=='bebe'){unknown.push(t);continue;}
   for(const c of top.categories){
      const name=clean(c.name),n=norm(name);
      if(!name||!validId(c.id))throw Error('Subcategoría inesperada.');
      if(k==='bebe'&&n!=='alimentacion infantil'||n==='velas y decoracion'){skipped.push(t+' / '+name);continue;}
      if(seen.has(String(c.id)))continue;seen.add(String(c.id));
      jobs.push({id:String(c.id),category:t+' / '+name});
   }
 }
 if(!jobs.length)throw Error('No se han encontrado categorías de alimentación.');
 return {jobs,unknown,skipped};
}
function collect(payload,job,products){
 if(String(payload.id)!==job.id||!Array.isArray(payload.categories))throw Error('Subcategoría incompleta: '+job.category);
 let count=0;
 function walk(n){
  if(!n||typeof n!=='object')return;
  if(Array.isArray(n)){n.forEach(walk);return;}
  if(Array.isArray(n.products))for(const p of n.products){
    const id=String(p.id??''),name=clean(p.display_name);
    if(!validId(id)||!name){console.warn('Referencia omitida en '+job.category+' | ID: '+JSON.stringify(p.id??null)+' | Nombre: '+JSON.stringify(p.display_name??null));continue;}
    count++;if(!products.has(id))products.set(id,{productId:id,name,category:job.category,brand:clean(p.brand),ean:typeof p.ean==='string'?p.ean:''});
  }
  for(const [key,value] of Object.entries(n))if(key!=='products')walk(value);
 }
 walk(payload);return count;
}
function differences(before,after){
 const a=new Map(before.products.map(x=>[x.productId,x])),b=new Map(after.products.map(x=>[x.productId,x]));
 return {added:[...b.keys()].filter(k=>!a.has(k)),removed:[...a.keys()].filter(k=>!b.has(k)),changed:[...b.keys()].filter(k=>a.has(k)&&['name','brand','category','ean'].some(f=>a.get(k)[f]!==b.get(k)[f]))};
}
async function download(onProgress=()=>{},fetcher=fetch,delay=2000){
 const tree=await get('categories/',fetcher),plan=categoryPlan(tree),products=new Map();
 let completed=0;
 for(const job of plan.jobs){
   collect(await get('categories/'+job.id+'/',fetcher),job,products);
   completed++;onProgress(completed,plan.jobs.length,products.size);
   if(delay&&completed<plan.jobs.length)await sleep(delay);
 }
 if(!products.size)throw Error('No se han recibido productos; se mantiene el catálogo anterior.');
 return validate({schema:'ada-mercadona-catalog-v1',fetchedAt:new Date().toISOString(),products:[...products.values()].sort((a,b)=>a.name.localeCompare(b.name,'es')),unknownCategories:plan.unknown,skippedCategories:plan.skipped});
}
const api={download,validate,differences,categoryPlan,collect,SOURCE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.ADAMercadona=api;
})(typeof globalThis!=='undefined'?globalThis:this);
