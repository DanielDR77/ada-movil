// Ejecutar desde cualquier directorio: node prueba-v18-4/actualizar_mercadona.cjs
// Solo actualiza el índice de nombres. Conserva la última versión si falla una descarga.
const fs=require('node:fs/promises'),path=require('node:path');
const c=require('./mercadona.js'),file=path.join(__dirname,'mercadona-catalog.json');
(async()=>{
 const old=c.validate(JSON.parse(await fs.readFile(file,'utf8')));
 const next=await c.download((n,total,products)=>console.log(n+'/'+total+' categorías · '+products+' referencias'));
 if(next.unknownCategories.length)throw Error('Nuevas categorías pendientes de clasificación: '+next.unknownCategories.join(', '));
 if(old.products.length&&next.products.length<old.products.length*0.8)throw Error('Descenso superior al 20%; revisión necesaria; no se sustituye el catálogo.');
 next.diff=c.differences(old,next);
 const change={date:next.fetchedAt,previousDate:old.fetchedAt,...next.diff,count:next.products.length};
 const historyFile=path.join(__dirname,'mercadona-historial.json');
 const previous=await fs.readFile(historyFile,'utf8').then(JSON.parse).catch(e=>{if(e.code==='ENOENT')return [];throw e});
 if(!Array.isArray(previous))throw Error('Historial dañado.');
 await fs.writeFile(file+'.tmp',JSON.stringify(next,null,2)+'\n');
 await fs.writeFile(historyFile+'.tmp',JSON.stringify([change,...previous],null,2)+'\n');
 await fs.rename(file+'.tmp',file);
 await fs.rename(historyFile+'.tmp',historyFile);
 console.log('Catálogo actualizado. Sin modificar valores de HC.');
})().catch(e=>{console.error(e.message);process.exitCode=1});
