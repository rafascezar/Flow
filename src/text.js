let fonts=null,loading=null;
export const textFontsReady=()=>!!fonts;
export function loadTextFonts(){if(fonts)return Promise.resolve();if(!loading)loading=import('./fonts/data.js').then(module=>{fonts=module.default;}).catch(error=>{loading=null;throw error;});return loading;}
export function graphHasText(graph){return graph.nodes.some(n=>n.data.kind==='text'||n.data.kind==='group'&&graphHasText(n.data.graph));}
export function refreshTextGeometry(graph){return {...graph,nodes:graph.nodes.map(n=>n.data.kind==='text'?{...n,data:{...n.data}}:n.data.kind==='group'?{...n,data:{...n.data,graph:refreshTextGeometry(n.data.graph)}}:n)};}
export const TEXT_FONTS=[{id:'sans',name:'Flow Sans'},{id:'serif',name:'Flow Serif'},{id:'mono',name:'Flow Mono'}];
export const TEXT_STYLES=['regular','bold','italic','bolditalic'];
export function normalizeText(value){return String(value??'').replace(/\r\n?/g,'\n').replace(/\t/g,'    ').replace(/[\x00-\x08\x0b-\x1f\x7f]/g,'').normalize('NFC').slice(0,256);}
export function fontStyle(p){return {fontFamily:`"Flow ${p.font==='serif'?'Serif':p.font==='mono'?'Mono':'Sans'}"`,fontWeight:p.style?.includes('bold')?700:400,fontStyle:p.style?.includes('italic')?'italic':'normal'};}
export function textLayout(p){
 if(!fonts){const size=p.size??180,lines=normalizeText(p.text).split('\n');return {font:null,lines:[],width:Math.max(...lines.map(l=>l.length))*size*.65,height:Math.max(1,lines.length)*size*(p.lineHeight??1.2),lineHeight:size*(p.lineHeight??1.2),q:0,top:0,baseline:0,unsupported:[]};}
 const font=fonts[(p.font||'sans')+'-'+(p.style||'regular')]||fonts['sans-regular'],text=normalizeText(p.text),size=p.size??180,q=size/font.units,tracking=(p.tracking||0)/1000*size;
 const lines=text.split('\n').map(line=>{let x=0,previous=null;const glyphs=Array.from(line).map(char=>{const code=char.codePointAt(0),actual=font.glyphs[code]?code:63,glyph=font.glyphs[actual];if(previous!==null)x+=(font.kern[previous+','+actual]||0)*q;const item={char,code:actual,glyph,x};x+=glyph[0]*q+tracking;previous=actual;return item;});return {glyphs,width:Math.max(0,x-(glyphs.length?tracking:0))};});
 const width=Math.max(0,...lines.map(l=>l.width)),lineHeight=size*(p.lineHeight??1.2),height=(font.ascender-font.descender)*q+Math.max(0,lines.length-1)*lineHeight,top=-height/2;
 return {font,lines,width,height,lineHeight,q,top,baseline:top+font.ascender*q,unsupported:[...new Set(Array.from(text).filter(c=>c!=='\n'&&!font.glyphs[c.codePointAt(0)]))]};
}
function glyphPaths(commands,dx,dy,q){const paths=[];let path=null,current=null;
 const point=(x,y)=>[dx+x*q,dy-y*q],zero=()=>({in:[0,0],out:[0,0]});
 const finish=()=>{if(path?.points.length>1){const a=path.points[0],b=path.points.at(-1);if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6){path.handles[0].in=path.handles.at(-1).in;path.points.pop();path.handles.pop();}paths.push(path);}path=null;};
 const add=p=>{path.points.push(p);path.handles.push(zero());current=p;};
 for(let i=0;i<commands.length;){const op=commands[i++];if(op==='M'){finish();path={points:[],handles:[],closed:true,fill:true,width:0,opacity:1,fillRule:'nonzero'};add(point(commands[i++],commands[i++]));}else if(op==='L'){add(point(commands[i++],commands[i++]));}else if(op==='Q'||op==='C'){const start=current,a=point(commands[i++],commands[i++]),b=point(commands[i++],commands[i++]);let c1,c2,end;if(op==='Q'){end=b;c1=start.map((v,j)=>v+(a[j]-v)*2/3);c2=end.map((v,j)=>v+(a[j]-v)*2/3);}else{c1=a;c2=b;end=point(commands[i++],commands[i++]);}path.handles.at(-1).out=c1.map((v,j)=>v-start[j]);add(end);path.handles.at(-1).in=c2.map((v,j)=>v-end[j]);}else if(op==='Z')finish();else throw new Error('Invalid bundled glyph.');}finish();return paths;
}
export function textPaths(params){if(!fonts)throw new Error('Preparing text fonts…');const layout=textLayout(params),paths=[];let character=0;layout.lines.forEach((line,row)=>{const left=-layout.width/2+(params.align==='right'?layout.width-line.width:params.align==='centre'?(layout.width-line.width)/2:0);for(const item of line.glyphs){const glyph=glyphPaths(item.glyph[1],left+item.x,layout.baseline+row*layout.lineHeight,layout.q);for(const path of glyph)paths.push({...path,glyph:character});character++;}});return {paths,layout};}
