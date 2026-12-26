import paper from 'paper';
import {tokenPaint,validateTokenNames} from './color-tokens.js';
// App-icon paints are layer-local; component definitions continue to own geometry.
const MOST_SHAPES=500, MOST_OUTLINE=200000; // an SVG's shapes are saved with its icon
const hex=/^#[0-9a-f]{6}$/i;
export function validateGradient(value) {
  if(!value || !['linear','radial'].includes(value.type))throw Error('Invalid gradient type');
  const keys=value.type==='linear'?['x1','y1','x2','y2']:['cx','cy','r'];
  for(const key of keys)if(!Number.isFinite(value[key]) || value[key]<0 || value[key]>1)throw Error(`Gradient ${key} must be from 0 to 1`);
  if(value.type==='linear' && value.x1===value.x2 && value.y1===value.y2 || value.type==='radial' && value.r===0)throw Error('Gradient needs a nonzero span');
  if(!Array.isArray(value.stops) || value.stops.length<2 || value.stops.length>16)throw Error('Gradient needs 2–16 stops');
  let last=-1;
  for(const stop of value.stops){if(!Number.isFinite(stop.offset) || stop.offset<0 || stop.offset<last || stop.offset>1 || !hex.test(stop.color) || !Number.isFinite(stop.opacity) || stop.opacity<0 || stop.opacity>1)throw Error('Invalid gradient stop');validateTokenNames(stop,['token'],'Gradient stop');last=stop.offset;}
  return structuredClone(value);
}
export function defaultGradient(type) {return {type,...(type==='linear'?{x1:0,y1:0,x2:1,y2:1}:{cx:0.5,cy:0.5,r:0.5}),stops:[{offset:0,color:'#0267e0',opacity:1},{offset:1,color:'#b450ed',opacity:1}]};}
export function gradientSVG(layer,glyph,prefix,mono=false,useColorTokens=false) {
  if(!layer.fillGradient || mono || glyph.output?.profile==='menu-bar' || glyph.output?.colorMode==='single')return null;
  const g=validateGradient(layer.fillGradient);let hash=2166136261;for(const ch of JSON.stringify([glyph.name,layer.d,g]))hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  const id=`${prefix.replace(/[^a-z0-9_-]/gi,'-')}-${(hash>>>0).toString(16)}`;
  const tag=g.type==='linear'?'linearGradient':'radialGradient',keys=g.type==='linear'?['x1','y1','x2','y2']:['cx','cy','r'];
  const attrs=keys.map(k=>`${k}="${g[k]}"`).join(' ');
  const path=new paper.CompoundPath({pathData:layer.d||'',insert:false}),bounds=path.bounds;path.remove();
  const transform=`translate(${bounds.x} ${bounds.y}) scale(${Math.max(bounds.width,1e-9)} ${Math.max(bounds.height,1e-9)})`;
  const stops=g.stops.map(s=>`<stop offset="${s.offset}" stop-color="${useColorTokens && glyph.output?.useColorTokens && s.token ? tokenPaint(s.token,s.color) : s.color}" stop-opacity="${s.opacity}"/>`).join('');
  return {fill:`url(#${id})`,defs:`<${tag} id="${id}" gradientUnits="userSpaceOnUse" gradientTransform="${transform}" ${attrs}>${stops}</${tag}>`};
}
/** what an SVG was made of, saved with its picture so it can become editable shapes later */
export function validShapes({width,height,paths}) {
  const size=v=>Number.isFinite(v) && v>=1e-3 && v<=1e6;
  return size(width) && size(height) && Array.isArray(paths) && paths.length>0 && paths.length<=MOST_SHAPES && paths.every(p=>typeof p?.d==='string') && paths.reduce((sum,p)=>sum+p.d.length,0)<=MOST_OUTLINE
    && paths.every(p=>/^[MmLlHhVvCcSsQqTtAaZz\d\s.,eE+-]+$/.test(p.d) && (p.d.match(/[\d.]+(?:e[+-]?\d+)?/gi)||[]).every(n=>+n<=1e7) && ['fill','stroke'].includes(p.paint) && (p.paint==='fill' || size(p.strokeWidth)) && (p.rule==null || p.rule==='evenodd'));
}
export function validateReferenceImage(ref) {
  if(!ref || typeof ref.src!=='string' || ref.src.length>12*1024*1024 || !/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(ref.src))throw Error('Reference must be an embedded PNG, JPEG or WebP');
  for(const k of ['x','y','width','height','opacity'])if(!Number.isFinite(ref[k]))throw Error('Invalid reference placement');
  if(ref.width<=0 || ref.height<=0 || ref.width>10000 || ref.height>10000 || Math.abs(ref.x)>10000 || Math.abs(ref.y)>10000 || ref.opacity<0 || ref.opacity>1)throw Error('Invalid reference bounds/opacity');
  for(const k of ['visible','locked','includeInExport'])if(typeof ref[k]!=='boolean')throw Error('Invalid reference visibility/export setting');
  if(typeof ref.name!=='string' || ref.name.length>256)throw Error('Invalid reference name');
  if(ref.crop!=null){const c=ref.crop;if(typeof c!=='object' || !['l','t','r','b'].every(k=>Number.isFinite(c[k]) && c[k]>=0) || c.l+c.r>=1 || c.t+c.b>=1)throw Error('Invalid reference crop');}
  if(ref.credit!=null && (typeof ref.credit!=='string' || ref.credit.length>300))throw Error('Invalid reference credit');
  if(ref.shapes!=null && !validShapes(ref.shapes))throw Error('Invalid reference shapes');
  return structuredClone(ref);
}
export function referenceSVG(glyph,editing=false) {
  const r=glyph.referenceImage;
  if(!r || !r.visible || !editing && (!r.includeInExport || glyph.output?.profile==='menu-bar'))return '';
  validateReferenceImage(r);
  const image=`<image data-reference-image="true" href="${r.src}" x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" opacity="${r.opacity}" preserveAspectRatio="none" pointer-events="none"/>`;
  if(!r.crop || !(r.crop.l+r.crop.t+r.crop.r+r.crop.b))return image;
  const [x,y,w,h]=[r.x+r.width*r.crop.l,r.y+r.height*r.crop.t,r.width*(1-r.crop.l-r.crop.r),r.height*(1-r.crop.t-r.crop.b)];
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden" preserveAspectRatio="none">${image}</svg>`;
}
