const Jelly=(()=>{
 const W=595.2756,H=841.8898,S=260.7874/1300,cream='#fff7da',red='#c30808',ink='#19130b';
 const positions=Array.from({length:6},(_,i)=>[28.34646+i%2*277.79524,17.00787+Math.floor(i/2)*269.29134]);
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.ceil(w),height:Math.ceil(h)});
 function fields(items){
  const out=[],short=s=>s.slice(0,6)+s.slice(8);
  positions.forEach(([x,y],i)=>{
   function add(key,value,a,b,w,h,size,bg,color=ink,font='Arial'){
    out.push({key,value,x:x+a*S,y:y+b*S,w:w*S,h:h*S,size:size*S,bg,color,font,align:'center',i,mask:{x:x+a*S,y:y+b*S,w:w*S,h:h*S,bg}})
   }
   add('MFD',short(items[0]),570,675,342,47,44,cream);
   add('EXP',short(items[1]),570,734,342,44,42,cream);
   add('Price',items[2].replace('Rs.','Rs. '),594,790,314,64,57,red,'#ffffff');
   if(+$('grams').value!==200)add('Weight',$('grams').value+'g',992,653,147,63,49,'#fff1ae','#411503');
   if($('product').value.trim()!=='Jelly Pudding')add('Product',$('product').value,422,556,495,75,54,'#ffdf00','#10112e','Georgia');
   if($('batch').value.trim())add('Batch',$('batch').value,460,192,315,41,32,cream);
  });return out
 }
 function paint(c,arr){
  for(const {mask:m} of arr)if(m){c.fillStyle=m.bg;c.fillRect(m.x,m.y,m.w,m.h)}
  for(const f of arr){
   const {x,y,w,h}=f;c.fillStyle=f.bg;c.fillRect(x,y,w,h);
   c.fillStyle=f.color;c.font='bold '+f.size+'px '+f.font;c.textAlign=f.align;c.textBaseline='middle';
   c.fillText(f.value,x+(f.align==='center'?w/2:f.align==='left'?0.5:w-0.5),y+h*.54,w-1);
  }
 }
 function empty(c,n){c.fillStyle='white';positions.slice(n).forEach(([x,y])=>c.fillRect(x-1,y-1,263,263))}
 function preview(svg,items){
  const c=canvas(W*3,H*3),ctx=c.getContext('2d');ctx.scale(3,3);paint(ctx,fields(items));const qty=+$('qty').value;empty(ctx,qty);
  const im=document.createElementNS(svg.namespaceURI,'image');im.setAttribute('width','595.5');im.setAttribute('height','842.25');im.setAttribute('href',c.toDataURL());svg.append(im);
  $('count').textContent=qty+' labels · '+Math.ceil(qty/6)+' × A4'
 }
 async function generate(bytes,arr,qty,repeat=1){
  const doc=await PDFLib.PDFDocument.load(bytes.slice(0)),page=doc.getPage(0),{width,height}=page.getSize();
  const {x:ox,y:oy,height:ch}=page.getCropBox();
  for(const {mask:m} of arr)if(m){
   const rgb=m.bg.slice(1).match(/../g).map(h=>parseInt(h,16)/255);
   page.drawRectangle({x:m.x,y:height-m.y-m.h,width:m.w,height:m.h,color:PDFLib.rgb(...rgb)})
  }
  const copies=qty?Math.ceil(qty/6):repeat;
  for(const f of arr){
   const s=Math.min(6,4096/f.w,4096/f.h),tile=canvas(f.w*s,f.h*s),ctx=tile.getContext('2d');
   ctx.scale(tile.width/f.w,tile.height/f.h);paint(ctx,[{...f,x:0,y:0}]);
   const img=await doc.embedPng(tile.toDataURL());
   page.drawImage(img,{x:ox+f.x,y:oy+ch-f.y-f.h,width:f.w,height:f.h})
  }
  let last=page;
  if(copies>1){
   const background=await doc.embedPage(page);
   for(let i=1;i<copies;i++){last=doc.addPage([width,height]);last.drawPage(background)}
  }
  if(qty%6)positions.slice(qty%6).forEach(([x,y])=>last.drawRectangle({x:x-1,y:height-y-262,width:263,height:263,color:PDFLib.rgb(1,1,1)}));
  return new Blob([await doc.save()],{type:'application/pdf'})
 }
 const dialog=document.createElement('dialog');document.body.append(dialog);
 dialog.innerHTML=`<div class="previewHead"><h3>Template studio</h3><button class="btn" id="closeEdit">Close</button></div>
 <div class="bar"><label>Import single-page PDF<input type="file" id="source" accept="application/pdf"></label><label>Saved on this device<select id="saved"></select></label><button class="btn" id="loadEdit">Open</button><button class="btn" id="trash">Delete / Restore</button></div>
 <div id="feedback" role="status"></div>
 <div class="editGrid"><div><div class="bar"><button class="btn" id="zoom">Zoom ×2</button><button class="btn" id="undo">Undo</button><button class="btn" id="redo">Redo</button><button class="btn" id="resetEdit">Reset</button></div><div id="board"><canvas id="sheet" width="1" height="1"></canvas></div></div>
 <section id="tools"><label>Template name<input id="titleEdit" maxlength="80"></label>
 <div class="bar"><button class="btn" id="saveEdit">Save</button><button class="btn" id="duplicate">Save copy</button></div>
 <p class="notice">Drag a box to move it or its lower right corner to resize. The background covers existing print only inside the box. Check before printing.</p>
 <label>Field<select id="pick"></select></label><div class="bar"><button class="btn" id="add">+ Text</button><button class="btn" id="remove">Remove</button></div>
 <label>Text / අගය<input id="value" maxlength="100"></label>
 <label><input id="sync" type="checkbox" checked style="width:auto"> Match same field on all labels</label>
 <div class="fields"><label>Font<select id="font"><option>Arial</option><option>Georgia</option><option>monospace</option><option>sans-serif</option></select></label><label>Alignment<select id="align"><option>center</option><option>left</option><option>right</option></select></label>
 <label>Text<input id="color" type="color"></label><label>Background<input id="bg" type="color"></label>
 ${['size','x','y','w','h'].map((k,i)=>'<label>'+['Font size','X','Y','Width','Height'][i]+' (pt)<input type="number" step="0.1" id="'+k+'"></label>').join('')}
 <label id="copiesLabel">Pages<input type="number" value="1" min="1" max="100" id="copies"></label></div>
 <div class="bar"><button class="btn" id="clone">Repeat in 2 × 3 grid</button><button class="btn primary" id="finish">Download PDF</button></div></section></div>`;
 const el=k=>dialog.querySelector('#'+k),msg=s=>el('feedback').textContent=s;
 const props=['value','font','align','color','bg','size','x','y','w','h'],numbers=props.slice(5);
 const sheet=el('sheet'),ctx=sheet.getContext('2d');
 let data,bg,idx=0,initial,undo=[],redo=[],drag,db,seq=0;
 const copy=a=>structuredClone(a);
 async function storage(mode,run){
  db??=await new Promise((ok,no)=>{const q=indexedDB.open('rusandu-label-layouts',1);q.onupgradeneeded=()=>q.result.createObjectStore('layouts',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
  return new Promise((ok,no)=>{const tx=db.transaction('layouts',mode),q=run(tx.objectStore('layouts'));tx.oncomplete=()=>ok(q.result);tx.onabort=()=>no(tx.error)})
 }
 const read=id=>storage('readonly',s=>s.get(id)),write=d=>storage('readwrite',s=>s.put(d));
 async function list(){const all=await storage('readonly',s=>s.getAll());el('saved').replaceChildren(new Option('Choose template',''),...all.map(d=>new Option((d.deleted?'Deleted · ':'')+d.title,d.id)))}
 function render(){
  if(!data)return;
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(bg,0,0);ctx.scale(sheet.width/data.w,sheet.height/data.h);paint(ctx,data.arr);
  const f=data.arr[idx];if(f){ctx.strokeStyle='#0089f7';ctx.lineWidth=1;ctx.strokeRect(f.x,f.y,f.w,f.h);ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(f.x+f.w-3,f.y+f.h-3,6,6)}
 }
 function refresh(){
  if(!data)return;
  idx=Math.max(0,Math.min(idx,data.arr.length-1));const f=data.arr[idx];
  el('pick').replaceChildren(...data.arr.map((a,i)=>new Option((a.i==null?'':'#'+(a.i+1)+' · ')+a.key+' — '+a.value,i)));el('pick').value=idx;
  for(const k of props){el(k).disabled=!f;el(k).value=f?(numbers.includes(k)?+f[k].toFixed(2):f[k]):k==='bg'?'#ffffff':k==='color'?'#000000':''}
  render()
 }
 function record(){undo.push(copy(data.arr));if(undo.length>80)undo.shift();redo=[]}
 function edit(k,v){
  const f=copy(data.arr[idx]);if(!f)return;
  for(const a of data.arr)if(a===f||(el('sync').checked&&f.i!=null&&f.key===a.key&&a.i!=null)){
   a[k]=k==='x'||k==='y'?a[k]+v-f[k]:v;
   a.w=Math.min(data.w,Math.max(3,a.w));a.h=Math.min(data.h,Math.max(3,a.h));a.x=Math.min(data.w-a.w,Math.max(0,a.x));a.y=Math.min(data.h-a.h,Math.max(0,a.y));a.size=Math.min(200,Math.max(1,a.size))
  }
 }
 for(const k of props){el(k).oninput=()=>{if(!data||numbers.includes(k)&&!el(k).value)return;record();edit(k,numbers.includes(k)?+el(k).value:el(k).value);render()};el(k).onchange=refresh}
 function button(id,fn,needs=true){el(id).onclick=async()=>{try{if(needs&&!data)return msg('Open a PDF first.');await fn()}catch(e){msg(e.message)}}}
 button('closeEdit',()=>dialog.close(),false);button('zoom',()=>sheet.style.width=sheet.style.width==='200%'?'100%':'200%');
 button('undo',()=>{if(undo.length){redo.push(data.arr);data.arr=undo.pop();refresh()}});
 button('redo',()=>{if(redo.length){undo.push(data.arr);data.arr=redo.pop();refresh()}});
 button('resetEdit',()=>{record();data.arr=copy(initial);refresh()});
 el('pick').onchange=()=>{idx=+el('pick').value;refresh()};
 button('add',()=>{record();idx=data.arr.length;data.arr.push({key:'Text '+crypto.randomUUID().slice(0,4),value:'Text',x:20,y:20,w:80,h:16,size:11,bg:'#ffffff',color:ink,font:'Arial',align:'center'});refresh()});
 button('remove',()=>{record();data.arr.splice(idx,1);refresh()});
 button('clone',()=>{const f=data.arr[idx];if(!f||f.i!=null||f.x+f.w>data.w/2||f.y+f.h>data.h/3)return msg('Place a new box in the top-left grid cell first.');record();f.i=0;for(let i=1;i<6;i++)data.arr.push({...f,i,x:f.x+(i%2)*data.w/2,y:f.y+Math.floor(i/2)*data.h/3});refresh()});
 function point(e){const b=sheet.getBoundingClientRect();return [(e.clientX-b.x)*data.w/b.width,(e.clientY-b.y)*data.h/b.height]}
 sheet.onpointerdown=e=>{if(!data)return;const [x,y]=point(e),i=data.arr.findLastIndex(a=>x>=a.x-2&&x<=a.x+a.w+3&&y>=a.y-2&&y<=a.y+a.h+3);if(i<0)return;idx=i;const f=data.arr[i];record();drag={x,y,f:copy(f),resize:x>f.x+f.w-5&&y>f.y+f.h-5};sheet.setPointerCapture(e.pointerId);refresh()};
 sheet.onpointermove=e=>{if(!drag)return;const [x,y]=point(e),{f,resize}=drag;edit(resize?'w':'x',(resize?f.w:f.x)+x-drag.x);edit(resize?'h':'y',(resize?f.h:f.y)+y-drag.y);render()};
 sheet.onlostpointercapture=()=>{drag=null;refresh()};
 async function load(d){
  const token=++seq;msg('Preparing preview…');
  const js=await import('./pdf.min.mjs');js.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
  const doc=await js.getDocument({data:new Uint8Array(d.bytes.slice(0)),isEvalSupported:false,useSystemFonts:true}).promise;
  try{
   if(doc.numPages!==1)throw Error('Import one page at a time.');
   const p=await doc.getPage(1);if(p.rotate||p.userUnit!==1)throw Error('Use an unrotated PDF with standard units.');
   const {width:w,height:h}=p.getViewport({scale:1}),vp=p.getViewport({scale:Math.min(3,2400/Math.max(w,h))}),image=canvas(vp.width,vp.height);
   await p.render({canvasContext:image.getContext('2d'),viewport:vp}).promise;if(token!==seq)return;
   data={...d,w,h};bg=image;sheet.width=bg.width;sheet.height=bg.height;sheet.style.width='100%';idx=0;undo=[];redo=[];initial=copy(d.arr);el('titleEdit').value=d.title;el('copiesLabel').hidden=!!d.qty;el('copies').value=1;refresh();msg(d.qty?d.qty+' labels · first sheet layout':'Add text boxes over fields to replace them.')
  }finally{await doc.destroy()}
 }
 el('source').onchange=async e=>{try{const f=e.target.files[0];if(f)await load({bytes:await f.arrayBuffer(),arr:[],title:f.name.replace(/\.pdf$/i,'')})}catch(e){msg(e.message)}finally{el('source').value=''}};
 button('loadEdit',async()=>{const d=await read(el('saved').value);if(!d||d.deleted)return msg('Choose an active template.');await load(d)},false);
 button('trash',async()=>{const d=await read(el('saved').value);if(!d)return;d.deleted=!d.deleted;await write(d);await list();msg(d.deleted?'Moved to deleted templates.':'Template restored.')},false);
 async function save(dup){const title=el('titleEdit').value.trim();if(!title)return msg('Enter a template name.');data.title=title+(dup?' copy':'');if(dup||!data.id)data.id=crypto.randomUUID();el('titleEdit').value=data.title;await write(data);await list();el('saved').value=data.id;msg('Saved on this device.')}
 button('saveEdit',()=>save(false));button('duplicate',()=>save(true));
 button('finish',async()=>{if(!data.qty&&!el('copies').checkValidity())return msg('Choose 1–100 pages.');const blob=await generate(data.bytes,copy(data.arr),data.qty,+el('copies').value);sendToBrowser(new File([blob,'Rusandu-custom.pdf'],{type:'application/pdf'}))});
 async function open(bytes,items){
  dialog.showModal();list().catch(()=>msg('Device storage unavailable.'));try{if(bytes)await load({bytes,arr:fields(items),title:'Jelly Pudding 200g',qty:+$('qty').value});else if(!data)msg('Choose a saved template or import a PDF.')}catch(e){msg(e.message)}
 }
 return {open,preview,export:(bytes,items)=>generate(bytes,fields(items),+$('qty').value)}
})();
