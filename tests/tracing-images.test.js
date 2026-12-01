import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,zipSync,strToU8} from 'fflate';
import {normalizeGlyph,libraryDocument,parseLibraryArchive} from '../src/library-io.js';
import {libraryZIP,readLibraryZIP} from '../src/library-zip.js';
import {tracingAssetId,validateTracingImages,createTracingCache} from '../src/tracing-images.js';

const bytes=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAAMklEQVR4nGP4T2PAMGoByRYwMDBQhImygGzXjlowasGoBaMWjFqApIimxTW1wagFBAEAuZ1ELdMEcvQAAAAASUVORK5CYII=','base64'));
const asset=await tracingAssetId(bytes);
const reference={id:'trace-1',asset,name:'source.png',x:0,y:2,width:24,height:20,opacity:0.4,visible:true,locked:true};
const glyph={name:'trace',layers:[{id:'art',node:{shape:'line',x1:1,y1:1,x2:20,y2:20}}],tracingImages:[reference]};

test('ordinary icons retain multiple tracing placements without image bytes in the recipe',()=>{
 const result=normalizeGlyph({...glyph,tracingImages:[reference,{...reference,id:'trace-2',visible:false}]});
 assert.deepEqual(result.tracingImages,[reference,{...reference,id:'trace-2',visible:false}]);
 assert.doesNotMatch(JSON.stringify(libraryDocument([result])),/data:image|base64/);
 for(const patch of [{asset:'../source.png'},{width:0},{opacity:2},{locked:'yes'},{x:Infinity}])assert.throws(()=>validateTracingImages([{...reference,...patch}]));
 assert.throws(()=>validateTracingImages([reference,reference]),/duplicate/i);
});

test('ZIP keeps deduplicated binary references beside library.json and restores metadata and bytes',async()=>{
 const doc=libraryDocument([glyph],'all',new Map([['trace',{...glyph,tracingImages:[{...reference,id:'original'}]}]]));
 const packed=await libraryZIP(doc,()=>'<svg/>',{root:'set',getTracingAsset:async id=>{assert.equal(id,asset);return new Blob([bytes],{type:'image/png'});}});
 const files=unzipSync(packed),paths=Object.keys(files).filter(path=>path.startsWith('set/references/'));
 assert.deepEqual(paths,[`set/references/${asset}.png`]);assert.deepEqual(files[paths[0]],bytes);
 assert.doesNotMatch(new TextDecoder().decode(files['set/library.json']),/base64/);
 const restored=parseLibraryArchive(readLibraryZIP(packed));
 assert.deepEqual(restored.glyphs[0].tracingImages,[reference]);assert.equal(restored.tracingAssets.get(asset).type,'image/png');
 assert.deepEqual(new Uint8Array(await restored.tracingAssets.get(asset).arrayBuffer()),bytes);
});

test('missing and altered reference assets fail visibly instead of creating a broken transferable library',async()=>{
 await assert.rejects(libraryZIP(libraryDocument([glyph]),()=>'<svg/>'),/reference.*asset/i);
 const manifest=strToU8(JSON.stringify(libraryDocument([glyph])));
 assert.throws(()=>readLibraryZIP(zipSync({'library.json':manifest})),/missing.*reference/i);
 const invalid=zipSync({'library.json':manifest,[`references/${asset}.png`]:new Uint8Array([1,2,3])});
 assert.throws(()=>readLibraryZIP(invalid),/reference/i);
});

test('unload revokes resident URLs and a late read cannot repopulate an unloaded or different icon',async()=>{
 const revoked=[];let finish;
 const cache=createTracingCache({getAsset:id=>id==='late'?new Promise(resolve=>finish=resolve):Promise.resolve(new Blob([bytes])),createURL:()=>`blob:${Math.random()}`,revokeURL:url=>revoked.push(url)});
 const loaded=await cache.load(['a']);assert.equal(cache.size,1);
 cache.clear();assert.equal(cache.size,0);assert.deepEqual(revoked,[loaded.get('a')]);
 const pending=cache.load(['late']);await cache.load(['b']);finish(new Blob([bytes]));
 assert.equal(await pending,null);assert.equal(cache.size,1);
 cache.dispose();assert.equal(cache.size,0);assert.equal(revoked.length,2);
});

test('placement and opacity changes reuse the resident source instead of rereading image bytes',async()=>{
 let reads=0;const revoked=[];
 const cache=createTracingCache({getAsset:async()=>{reads++;return new Blob([bytes]);},createURL:()=>`blob:${reads}`,revokeURL:url=>revoked.push(url)});
 const first=await cache.load(['a']);const second=await cache.load(['a']);assert.equal(first.get('a'),second.get('a'));assert.equal(reads,1);
 await cache.load([]);assert.equal(cache.size,0);assert.deepEqual(revoked,['blob:1']);
});
