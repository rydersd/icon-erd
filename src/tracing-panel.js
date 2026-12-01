import {MAX_TRACING_BYTES,tracingTypes,tracingAssetId,checkTracingBytes,createTracingCache} from './tracing-images.js';

export function createTracingPanel({root,canvas,getGlyph,getAsset,putAsset,commit,refresh,status,isActive=()=>true}) {
  const cache=createTracingCache({getAsset}),unloaded=new Set();
  let renderKey='',drawKey='',drawGeneration=0,disposed=false;
  const key=ref=>`${getGlyph().name}\0${ref.id}`;
  const make=(tag,text,parent,attrs={})=>{const el=document.createElement(tag);el.textContent=text;for(const [name,value]of Object.entries(attrs))el.setAttribute(name,value);parent.append(el);return el;};
  function draw(){
    const glyph=getGlyph(),refs=isActive()?(glyph.tracingImages||[]).filter(r=>r.visible&&!unloaded.has(key(r))):[];
    const next=JSON.stringify([glyph.name,refs]);if(drawKey===next)return;drawKey=next;
    const generation=++drawGeneration;canvas.replaceChildren();
    cache.load(refs.map(r=>r.asset)).then(urls=>{
      if(!urls||disposed||drawGeneration!==generation)return;
      for(const ref of refs){
        const image=document.createElementNS('http://www.w3.org/2000/svg','image');
        for(const [name,value]of Object.entries({href:urls.get(ref.asset),x:ref.x,y:ref.y,width:ref.width,height:ref.height,opacity:ref.opacity,'data-tracing-image':ref.id,'pointer-events':'none',preserveAspectRatio:'none'}))image.setAttribute(name,value);
        canvas.append(image);
      }
    }).catch(error=>{if(drawGeneration===generation&&!disposed){canvas.replaceChildren();cache.clear();status(error.message,true);}});
  }
  function save(){commit();refresh();}
  function render(){
    if(disposed)return;draw();
    const glyph=getGlyph(),refs=glyph.tracingImages||[];
    const next=JSON.stringify([glyph.name,refs,[...unloaded]]);if(renderKey===next)return;renderKey=next;
    const open=root.querySelector('details')?.open||false;root.replaceChildren();
    const panel=make('details','',root,{class:'panel disclosure-panel'});panel.open=open;
    make('summary','Tracing images',panel);
    const body=make('div','',panel,{class:'pad studio-fields'});
    make('p','Place images behind your icon. Stored images start locked. Hide or unload them when finished; library ZIPs keep their sources in references/.',body,{class:'lbl'});
    const file=make('input','',body,{type:'file',accept:'image/png,image/jpeg,image/webp','aria-label':'Add tracing image'});
    file.disabled=refs.length>=32;
    file.onchange=async()=>{
      const source=file.files[0],owner=getGlyph();if(!source)return;file.disabled=true;
      try{
        if(!tracingTypes[source.type]||source.size>MAX_TRACING_BYTES)throw Error('Choose a PNG, JPEG or WebP up to 8 MB.');
        const bytes=new Uint8Array(await source.arrayBuffer());checkTracingBytes(bytes,source.type);
        const bitmap=await createImageBitmap(source),ratio=bitmap.width/bitmap.height,tooLarge=bitmap.width*bitmap.height>32*1024*1024;bitmap.close();
        if(tooLarge)throw Error('Choose an image with at most 32 megapixels.');
        const asset=await tracingAssetId(bytes);
        await putAsset(asset,new Blob([bytes],{type:source.type}));
        if(disposed||getGlyph()!==owner){status('Tracing import cancelled because the icon changed.');return;}
        const width=ratio>=1?24:24*ratio,height=ratio>=1?24/ratio:24;
        (owner.tracingImages||=[]).push({id:crypto.randomUUID(),asset,name:source.name.slice(0,256),x:(24-width)/2,y:(24-height)/2,width,height,opacity:.4,visible:true,locked:true});
        save();status('Tracing image stored behind the icon; placement locked.');
      }catch(error){status(error.message,true);}finally{file.disabled=false;file.value='';}
    };
    refs.forEach(ref=>{
      const fieldset=make('fieldset','',body,{'data-tracing-reference':ref.id});make('legend',ref.name,fieldset);
      const change=()=>{if(!disposed&&getGlyph()===glyph&&(glyph.tracingImages||[]).includes(ref))save();};
      const input=(label,value,type,apply,attrs={})=>{
        const row=make('label',label,fieldset,{class:'studio-field'}),el=make('input','',row,{type,'aria-label':label,...attrs});
        if(type==='checkbox')el.checked=value;else el.value=value;
        el.onchange=()=>{
          if(getGlyph()!==glyph)return;
          if(!el.checkValidity()||(type==='number'&&!Number.isFinite(el.valueAsNumber))){el.value=value;el.reportValidity();return;}
          apply(type==='checkbox'?el.checked:el.valueAsNumber);change();
        };return el;
      };
      input('Show tracing image',ref.visible,'checkbox',value=>ref.visible=value);
      input('Lock tracing placement',ref.locked,'checkbox',value=>ref.locked=value);
      input('Tracing opacity',ref.opacity,'number',value=>ref.opacity=value,{min:0,max:1,step:.05});
      for(const name of ['x','y','width','height']){
        const el=input(`Tracing ${name}`,ref[name],'number',value=>{
          if(ref.locked)return;
          const ratio=name==='width'?value/ref.width:name==='height'?value/ref.height:1;
          if(['width','height'].includes(name)){
            if(ref.width*ratio>10000||ref.height*ratio>10000){status('Tracing dimensions must be at most 10000 units.',true);return;}
            ref.width*=ratio;ref.height*=ratio;
          }else ref[name]=value;
        },{min:['width','height'].includes(name) ? .001 : -10000,max:10000,step:.1});el.disabled=ref.locked;
      }
      const state=unloaded.has(key(ref));
      make('p',state?'Unloaded · source and placement saved':ref.visible?'Visible · loaded for this icon':'Hidden · image released',fieldset,{class:'lbl'});
      const load=make('button',state?'Load tracing image':'Unload tracing image',fieldset,{type:'button',class:'btn sm'});
      load.onclick=()=>{if(getGlyph()!==glyph)return;if(state)unloaded.delete(key(ref));else unloaded.add(key(ref));renderKey='';render();status(state?'Tracing image loaded.':'Tracing image unloaded; source and placement retained.');};
      const remove=make('button','Remove tracing placement',fieldset,{type:'button',class:'btn sm'});
      remove.onclick=()=>{if(getGlyph()!==glyph)return;glyph.tracingImages=refs.filter(r=>r!==ref);save();};
    });
  }
  return {render,dispose(){disposed=true;cache.dispose();canvas.replaceChildren();},get residentCount(){return cache.size;}};
}
