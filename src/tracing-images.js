// Recipes retain placement only. Binary sources live separately from icon/history data.
export const MAX_TRACING_BYTES=8*1024*1024;
export const tracingTypes={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
export function validateTracingImages(images) {
  if(!Array.isArray(images)||images.length>32)throw Error('Expected at most 32 tracing images per icon');
  const ids=new Set();
  for(const r of images){
    if(!r || typeof r.id!=='string' || !/^[a-z0-9-]{1,128}$/i.test(r.id) || ids.has(r.id))throw Error('Invalid or duplicate tracing image id');
    ids.add(r.id);
    if(!/^[a-f0-9]{64}$/.test(r.asset) || typeof r.name!=='string' || r.name.length>256)throw Error('Invalid tracing reference asset/name');
    for(const key of ['x','y','width','height','opacity'])if(!Number.isFinite(r[key]))throw Error('Invalid tracing placement');
    if(Math.abs(r.x)>10000||Math.abs(r.y)>10000||r.width<=0||r.height<=0||r.width>10000||r.height>10000||r.opacity<0||r.opacity>1)throw Error('Invalid tracing bounds/opacity');
    if(typeof r.locked!=='boolean'||typeof r.visible!=='boolean')throw Error('Invalid tracing visibility/lock');
  }
  return structuredClone(images);
}
export async function tracingAssetId(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),byte=>byte.toString(16).padStart(2,'0')).join('');
}
export function checkTracingBytes(bytes,type) {
  const starts=values=>values.every((value,i)=>bytes[i]===value);
  const valid=type==='image/png'?starts([137,80,78,71,13,10,26,10]):type==='image/jpeg'?starts([255,216,255]):type==='image/webp'&&starts([82,73,70,70])&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
  if(!valid || bytes.length>MAX_TRACING_BYTES)throw Error('Reference asset must be a PNG, JPEG or WebP up to 8 MB');
}
export function tracingAssetIds(document) {
  const ids=new Set();
  for(const glyph of [...document.glyphs,...(document.originals||[])])for(const ref of validateTracingImages(glyph.tracingImages||[]))ids.add(ref.asset);
  return ids;
}
export function decodeTracingAssets(values={}) {
  if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).length>10000)throw Error('Invalid tracing assets');
  const result=new Map();let total=0;
  for(const [id,src] of Object.entries(values)){
    if(!/^[a-f0-9]{64}$/.test(id)||typeof src!=='string'||src.length>12*1024*1024)throw Error('Invalid tracing asset');
    const match=/^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/]+=*)$/i.exec(src);
    if(!match)throw Error('Invalid reference asset encoding');
    const bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));checkTracingBytes(bytes,match[1]);
    total+=bytes.length;if(total>128*1024*1024)throw Error('Tracing assets exceed 128 MB');
    result.set(id,new Blob([bytes],{type:match[1]}));
  }
  return result;
}
export async function encodeTracingAssets(document,getAsset) {
  const result={};
  for(const id of tracingAssetIds(document)){
    const blob=await getAsset?.(id);if(!blob)throw Error(`Missing reference asset ${id}`);
    const bytes=new Uint8Array(await blob.arrayBuffer());checkTracingBytes(bytes,blob.type);
    if(await tracingAssetId(bytes)!==id)throw Error('Reference asset hash mismatch');
    let binary='';for(let at=0;at<bytes.length;at+=32768)binary+=String.fromCharCode(...bytes.subarray(at,at+32768));
    result[id]=`data:${blob.type};base64,${btoa(binary)}`;
  }
  return result;
}

// Only the visible icon owns object URLs. In-flight reads cannot resurrect unloaded images.
export function createTracingCache({getAsset,createURL=blob=>URL.createObjectURL(blob),revokeURL=url=>URL.revokeObjectURL(url)}) {
  const urls=new Map();let generation=0,closed=false;
  function clear(){generation++;for(const url of urls.values())revokeURL(url);urls.clear();}
  return {
    async load(ids){
      if(closed)return null;
      const token=++generation,wanted=new Set(ids);
      for(const [id,url]of urls)if(!wanted.has(id)){revokeURL(url);urls.delete(id);}
      try{for(const id of wanted){
          if(urls.has(id))continue;
          const blob=await getAsset(id);
          if(closed||token!==generation)return null;
          if(!blob)throw Error('Reference image is missing. Import its saved icon set again.');
          urls.set(id,createURL(blob));
        }
      }catch(error){if(closed||token!==generation)return null;clear();throw error;}
      return new Map(urls);
    },
    clear,
    dispose(){closed=true;clear();},
    get size(){return urls.size;},
  };
}
