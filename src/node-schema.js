import {SHAPES} from './primitives.js';
import {EXTENSIONS} from './extended.js';

export const W=1920,H=1080;
export const TYPES={shape:'#67ddd9',field:'#cba0f3',palette:'#f0adce',signal:'#edc669',image:'#389aff',material:'#8ed3bb',effects:'#f47f68'};
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const num=(label,value,min,max,step=1,unit='')=>({label,value,min,max,step,unit,type:'number'});
const select=(label,value,options)=>({label,value,options,type:'select'});
const input=(id,type,required=true)=>({id,type,required});
export const REGISTRY={
 followContour:{
  name:'Follow Contour',category:'Shape',out:'shape',icon:'followContour',bypass:'shape',
  description:'Connect the artwork you want to repeat to Moving Shape. Connect the outline you want it to travel along to Guide Path. The anchor on the moving outline meets the guide. Each input uses its longest contour.',
  inputs:[
   {...input('shape','shape'),label:'Moving Shape',description:'The geometry to copy and move.'},
   {...input('guide','shape'),label:'Guide Path',description:'The outline the copies travel along.'},
  ],
  params:{
   count:num('Copies',8,1,64,1),
   position:num('Position on guide path',0,0,100,.1,'%'),
   anchor:num('Anchor on moving outline',0,0,100,.1,'%'),
   speed:num('Speed along guide path',12,-100,100,.1,'%/s'),
   orientation:select('Copy orientation','tangent',['fixed','tangent','normal']),
   angle:num('Rotation offset',0,-360,360,1,'°'),
   scale:num('Copy scale',1,.05,8,.01,'×'),
   gap:num('Normal offset',0,-1920,1920,1,'px'),
  },
 },
 mergeShapes:{
  name:'Merge Shapes',category:'Shape',out:'shape',icon:'mergeShapes',bypass:'a',
  description:'Combine two geometry branches into one. Paths, holes and colours stay separate so both branches can share a downstream effect or renderer.',
  inputs:[input('a','shape'),input('b','shape',false)],params:{},
 },
 edgeEmitter:{
  name:'Edge Emitter',category:'Shape',out:'shape',icon:'edgeEmitter',bypass:'shape',
  description:'Emit particles and vector trails from a path. Stick follows the contour, then Launch direction blends the tangent with the outward normal. Corner presets synchronize particles on the longest contour. Open paths use even spacing and reverse at their ends.',
  inputs:[input('shape','shape')],
  params:{
   mode:select('Output','both',['both','particles','trails']),
   distribution:select('Distribution','manual',['manual','corners','cornersAndSides']),
   count:num('Particle count',24,1,64,1),
   lifetime:num('Lifetime',2.4,.1,10,.1,'s'),
   stick:num('Stick',42,0,100,1,'%'),
   direction:num('Launch direction · tangent to normal',22,0,100,1,'%'),
   followSpeed:num('Edge speed',260,0,1200,1,'px/s'),
   launchSpeed:num('Launch speed',360,0,1600,1,'px/s'),
   trailLength:num('Trail duration',.65,.02,4,.01,'s'),
   width:num('Stroke width',5,1,60,1,'px'),
   seed:num('Seed',7,0,65535,1),
  },
 },
 lightFan:{name:'Light Fan',category:'Renderers',out:'image',icon:'lightFan',bypass:'background',description:'Soft mirrored colour fans with outward gradient motion and a travelling horizon. Positive fan speed moves up above the horizon and down below it; positive horizon speed travels left.',inputs:[input('palette','palette',false),input('background','image',false)],params:{x:num('Origin X',0,-50,150,.1,'%'),y:num('Horizon Y',53,0,100,.1,'%'),spread:num('Fan spread',35,1,100,.1,'°'),reach:num('Light reach',180,10,400,1,'%'),intensity:num('Intensity',1,0,3,.01),reflection:num('Reflection',.72,0,1,.01),speed:num('Outward motion',.08,-1,1,.01,'Hz'),horizonSpeed:num('Horizon motion',.1,-1,1,.01,'Hz'),background:{label:'Background',value:'#01030e',type:'color'}}},

 circle:{name:'Circle',category:'Sources',out:'shape',icon:'circle',description:'A resolution-independent circular path.',inputs:[],params:{radius:num('Radius',340,10,1000,1,'px'),x:num('Centre X',760,-960,2880,1,'px'),y:num('Centre Y',540,-540,1620,1,'px')}},
 rectangle:{name:'Rectangle',category:'Sources',out:'shape',icon:'square',description:'A rounded rectangle, kept as an editable path.',inputs:[],params:{width:num('Width',640,20,1800,1,'px'),height:num('Height',640,20,1800,1,'px'),corner:num('Corner radius',80,0,600,1,'px'),x:num('Centre X',960,-960,2880,1,'px'),y:num('Centre Y',540,-540,1620,1,'px')}},
 triangle:{name:'Triangle',category:'Sources',out:'shape',icon:'triangle',description:'A parametric three-sided path.',inputs:[],params:{radius:num('Radius',370,10,1000,1,'px'),x:num('Centre X',960,-960,2880,1,'px'),y:num('Centre Y',540,-540,1620,1,'px')}},
 outline:{name:'Outline',category:'Shape',out:'shape',icon:'outline',description:'Turn a filled path into an outline. Geometry stays editable.',inputs:[input('shape','shape')],bypass:'shape',params:{width:num('Stroke width',48,1,240,1,'px')}},
 trim:{name:'Trim Path',category:'Shape',out:'shape',icon:'trim',description:'Reveal a percentage of the path, with a movable starting point.',inputs:[input('shape','shape')],bypass:'shape',params:{start:num('Start',0,0,100,1,'%'),end:num('End',88,0,100,1,'%'),offset:num('Offset',-20,-720,720,1,'°')}},
 transform:{name:'Transform',category:'Shape',out:'shape',icon:'transform',description:'Translate, rotate and scale incoming paths.',inputs:[input('shape','shape')],bypass:'shape',params:{x:num('Position X',0,-1920,1920,1,'px'),y:num('Position Y',0,-1080,1080,1,'px'),scale:num('Scale',1,.1,4,.01,'×'),rotation:num('Rotation',0,-360,360,1,'°')}},
 copy:{name:'Copy',category:'Shape',out:'shape',icon:'copy',description:'Create actual path instances with independent spacing and scale.',inputs:[input('shape','shape')],bypass:'shape',params:{count:num('Count',6,1,12),scale:num('Scale step',.87,.4,1.4,.01,'×'),x:num('Step X',75,-300,300,1,'px'),y:num('Step Y',12,-300,300,1,'px'),rotation:num('Rotation step',0,-90,90,1,'°'),fade:num('Opacity step',.91,.2,1,.01)}},
 deform:{hidden:true,name:'Deform (legacy)',category:'Shape',out:'shape',icon:'wave',description:'Move path points along their normals. Connect a Field to limit the effect.',inputs:[input('shape','shape'),input('mask','field',false)],bypass:'shape',params:{amount:num('Amount',27,0,160,1,'px'),frequency:num('Frequency',2.2,.1,10,.1),speed:num('Speed',.12,-1,1,.01,'Hz')}},
 radial:{name:'Radial Field',category:'Fields',out:'field',icon:'field',description:'A spatial mask and direction. Only connected nodes use this field.',inputs:[],params:{x:num('Position X',57,-50,150,1,'%'),y:num('Position Y',48,-50,150,1,'%'),radius:num('Radius',52,3,140,1,'%'),squash:num('Height ratio',.82,.2,2,.01,'×'),falloff:num('Falloff',.65,0,1,.01),core:num('Centre softness',.25,0,1,.01),strength:num('Strength',1,0,1,.01),invert:{label:'Invert',value:false,type:'boolean'}}},
 linear:{name:'Linear Field',category:'Fields',out:'field',icon:'linear',description:'A directional gradient mask in canvas space.',inputs:[],params:{x:num('Position X',50,-50,150,1,'%'),y:num('Position Y',50,-50,150,1,'%'),radius:num('Ramp width',65,3,150,1,'%'),angle:num('Direction',-25,-180,180,1,'°'),falloff:num('Softness',.7,0,1,.01),strength:num('Strength',1,0,1,.01),invert:{label:'Invert',value:false,type:'boolean'}}},
 colour:{name:'Colour',category:'Colour',out:'palette',icon:'colour',description:'One reusable solid colour and opacity. Connect to any renderer’s Colour input.',inputs:[],params:{colour:{label:'Colour',value:'#ffffff',type:'color'},opacity:num('Opacity',1,0,1,.01)}},
 palette:{name:'Gradient',category:'Colour',out:'palette',icon:'palette',description:'Map a shared value into colours. With no Value connected, use the regular image gradient.',inputs:[{...input('value','signal',false),label:'Colour mapping'}],params:{a:{label:'Shadow',value:'#071678',type:'color'},b:{label:'Midtone',value:'#147aff',type:'color'},c:{label:'Highlight',value:'#cbf8ff',type:'color'},offset:num('Offset',0,-1,1,.01)}},
 wave:{name:'Wave',category:'Values',out:'signal',icon:'wave',description:'Reusable repeating pattern for displacement, colour and materials. Sample across the canvas, along a path, per copy or uniformly. Connect Time to retime it.',inputs:[input('time','signal',false)],params:{domain:select('Sample by','spatial',['spatial','path','copy','uniform']),wave:select('Waveform','sine',['sine','triangle','square','sawtooth']),frequency:num('Frequency',2.2,0,24,.05),speed:num('Motion speed',.12,-2,2,.01,'Hz'),angle:num('Angle',45,-180,180,1,'°'),phase:num('Phase',0,-360,360,1,'°'),min:num('Minimum',0,-2000,2000,.01),max:num('Maximum',1,-2000,2000,.01)}},
 noise:{name:'Noise',category:'Values',out:'signal',icon:'noise',description:'One reusable, seeded smooth pattern. Sample it in space, along a path, per copy or uniformly. Connect Time to retime it independently.',inputs:[input('time','signal',false)],params:{domain:select('Sample by','spatial',['spatial','path','copy','uniform']),frequency:num('Frequency',1.8,.05,24,.05),speed:num('Evolution speed',.15,0,2,.01),seed:num('Seed',17,0,9999),octaves:num('Detail octaves',2,1,4),min:num('Minimum',0,-2000,2000,.01),max:num('Maximum',1,-2000,2000,.01),x:num('Pattern X',0,-1920,1920,1,'px'),y:num('Pattern Y',0,-1080,1080,1,'px')}},
 random:{name:'Random',category:'Values',out:'signal',icon:'random',description:'Stable seeded values for each copy, path sample or spatial cell. Scrubbing and export do not reshuffle the result.',inputs:[],params:{domain:select('Sample by','copy',['copy','path','spatial','uniform']),seed:num('Seed',31,0,9999),min:num('Minimum',0,-2000,2000,.01),max:num('Maximum',1,-2000,2000,.01)}},
 math:{name:'Math',category:'Values',out:'signal',icon:'math',description:'Combine reusable values or field weights. Multiply Noise by a field to localise its influence.',inputs:[input('a','signal',false),input('b','signal',false)],bypass:'a',params:{operation:select('Operation','multiply',['multiply','add','subtract','divide','min','max','power']),a:num('A fallback',1,-2000,2000,.01),b:num('B fallback',1,-2000,2000,.01)}},
 remap:{name:'Remap',category:'Values',out:'signal',icon:'remap',description:'Give a shared pattern a destination-specific range. The upstream Noise and every other connection stay independent.',inputs:[input('value','signal')],bypass:'value',params:{inMin:num('Input minimum',0,-2000,2000,.01),inMax:num('Input maximum',1,-2000,2000,.01),outMin:num('Output minimum',0,-2000,2000,.01),outMax:num('Output maximum',1,-2000,2000,.01),clamp:{label:'Clamp input',value:true,type:'boolean'},smooth:{label:'Smooth transition',value:false,type:'boolean'}}},
 time:{name:'Time',category:'Values',out:'signal',icon:'time',description:'The same deterministic time used by playback, scrubbing and export. Drive evolution or a numeric parameter through Math and Remap.',inputs:[],params:{speed:num('Rate',1,-10,10,.01),offset:num('Offset',0,-100,100,.01,'s')}},
 displace:{name:'Displace',category:'Shape',out:'shape',icon:'displace',description:'Sample any connected value at each path point and displace it. Neutral value keeps the original contour; the optional field limits the effect.',inputs:[input('shape','shape'),input('value','signal',false),input('mask','field',false)],bypass:'shape',params:{amount:num('Amount',90,-300,300,1,'px'),midpoint:num('Neutral value',.5,-2,2,.01),direction:select('Direction','normal',['normal','x','y'])}},
 resample:{name:'Resample',category:'Shape',out:'shape',icon:'resample',description:'Add evenly spaced points before deformation, including along straight edges. Lower spacing gives finer detail at a higher evaluation cost.',inputs:[input('shape','shape')],bypass:'shape',params:{spacing:num('Point spacing',10,1,100,1,'px')}},
 lfo:{name:'LFO',category:'Motion',out:'signal',icon:'signal',description:'Drive numeric attributes with a repeating value. An optional Time input retimes this signal independently.',inputs:[input('time','signal',false)],params:{wave:select('Waveform','sine',['sine','triangle','pulse']),frequency:num('Frequency',.2,0,3,.01,'Hz'),amplitude:num('Amplitude',35,0,10000,1),offset:num('Centre value',0,-10000,10000,1),phase:num('Phase',0,0,360,1,'°')}},
 optical:{name:'Contour Light',category:'Renderers',out:'image',icon:'optical',description:'Render geometry as stylised contour light, luminous edges and glow. Add effects or a glass material for further treatment.',inputs:[input('shape','shape'),input('palette','palette',false),input('field','field',false)],params:{glow:num('Light spread',38,0,120,1,'px'),strength:num('Glow intensity',.6,0,1,.01),body:num('Body opacity',.8,.05,1,.01),rim:num('Edge light',.85,0,1,.01),stretch:num('Field stretch',30,0,160,1,'px'),speed:num('Colour speed',.035,-.3,.3,.005,'Hz'),background:{label:'Background',value:'#070b22',type:'color'}}},
 mix:{name:'Mix',category:'Output',out:'image',icon:'mix',description:'Combine two rendered image branches. Shape data cannot connect here.',inputs:[input('a','image'),input('b','image',false)],bypass:'a',params:{amount:num('Mix amount',.5,0,1,.01)}},
 output:{name:'Output',category:'Output',out:'image',icon:'output',description:'The final image. Pin it to keep seeing the result while editing upstream nodes.',inputs:[input('image','image')],params:{}}
};
Object.assign(REGISTRY,EXTENSIONS,{shapes:SHAPES});
for(const kind of ['circle','rectangle','triangle','inlet'])REGISTRY[kind].hidden=true;
REGISTRY.optical.inputs.push(input('material','material',false),input('effects','effects',false),input('background','image',false));
REGISTRY.optical.params.renderer=select('Renderer','canvas',['canvas','gpu']);
REGISTRY.palette.params.stops={label:'Colour stops',value:[{colour:'#000000',position:0},{colour:'#ffffff',position:1}],type:'stops'};
REGISTRY.palette.params.angle=num('Angle',45,-180,180,1,'°');
REGISTRY.palette.params.interpolation=select('Interpolation','linear',['linear','smooth','constant']);
REGISTRY.palette.params.repeat=select('Repeat','clamp',['clamp','repeat','mirror']);
REGISTRY.palette.params.opacity=num('Opacity',1,0,1,.01);
for(const kind of ['optical','fluid']){REGISTRY[kind].inputs.find(p=>p.id==='palette').label='Colour';REGISTRY[kind].params.localColour={label:'Colour',value:'#ffffff',type:'color'};REGISTRY[kind].params.localOpacity=num('Colour opacity',1,0,1,.01);REGISTRY[kind].params.legacyPalette={label:'Legacy blue gradient',value:false,type:'boolean'};}
REGISTRY.optical.description='Render editable paths as light, with optional material, background and procedural effect inputs.';
// Colour sources and native paint controls share one parameter contract.
REGISTRY.palette.hidden=true;
REGISTRY.colour.inputs=[input('value','signal',false)];
Object.assign(REGISTRY.colour.params,{mode:select('Mode','solid',['solid','linear','radial','angular','diamond']),stops:{label:'Colour stops',value:[{colour:'#000000',position:0},{colour:'#ffffff',position:1}],type:'stops'},angle:num('Angle',0,-180,180,1,'°'),offset:num('Offset',0,-1,1,.01),repeat:select('Repeat','clamp',['clamp','repeat','mirror']),interpolation:select('Interpolation','linear',['linear','smooth','constant'])});
// Contour projection retains the source-relative colour mapping used by Liquid Light.
Object.assign(REGISTRY.colour.params,{projection:select('Projection','canvas',['canvas','contour']),gradientScale:num('Gradient scale',1.85,.05,8,.01),gradientSmooth:num('Gradient softness',.65,0,2,.01),colourDrift:num('Colour drift',0,-2,2,.01)});
Object.assign(REGISTRY.fluid.params,{driftAngle:num('Drift angle',45,-180,180,1,'°'),fluidity:num('Fluidity',1,0,1,.01),reach:num('Light reach',.55,0,2,.01),falloff:num('Light falloff',1.8,.2,6,.05),rim:num('Source rim',.26,0,2,.01),shapeFill:num('Source fill',0,0,1,.01),pulse:num('Emission pulse',.04,0,1,.01),grain:num('Grain',.18,0,1,.01),sourceDetail:select('Source detail','768',['512','768','1536','2048'])});
const paintControls=(definition,prefix,label)=>{for(const [key,def]of Object.entries(REGISTRY.colour.params)){const name=key==='mode'?prefix+'PaintMode':prefix+key[0].toUpperCase()+key.slice(1);definition.params[name]={...def,label:label+' '+def.label.toLowerCase(),section:prefix};}definition.inputs.push({...input(prefix+'Colour','palette',false),label:label+' colour'});};
REGISTRY.path.params.fillMode=select('Geometry','original',['original','filled','outline']);REGISTRY.path.params.strokeWidth=num('Stroke width',6,1,300,1,'px');paintControls(REGISTRY.text,'fill','Fill');paintControls(REGISTRY.text,'stroke','Stroke');paintControls(REGISTRY.path,'fill','Fill');paintControls(REGISTRY.path,'stroke','Stroke');
paintControls(REGISTRY.shapes,'fill','Fill');paintControls(REGISTRY.shapes,'stroke','Stroke');
REGISTRY.outline.params.overrideColour={label:'Override incoming colour',value:false,type:'boolean'};paintControls(REGISTRY.outline,'stroke','Stroke');
for(const kind of ['optical','fluid'])REGISTRY[kind].params.colourSource=select('Colour source','inherit',['inherit','local']);
export const CATEGORIES=['Sources','Shape','Fields','Values','Colour','Motion','Materials','Effects','Renderers','Assets','Output'];
// These are evaluation domains, not UI-only animation flags. Counts and global
// modes stay uniform; numeric attributes with a spatial meaning can vary locally.
for(const [kind,definition] of Object.entries(REGISTRY))for(const [key,p]of Object.entries(definition.params))if(p.type==='number')p.sample=definition.out==='signal'?'context':definition.out==='material'||definition.out==='effects'?'point':['deform','displace','outline'].includes(kind)||kind==='palette'||kind==='optical'&&key!=='speed'?'point':['shapes','circle','rectangle','triangle','transform','trim','resample'].includes(kind)||kind==='copy'&&key!=='count'||kind==='edgeEmitter'&&!['count','seed'].includes(key)||kind==='followContour'&&['anchor','angle','scale','gap'].includes(key)?'copy':'uniform';
export const CANVAS_PARAMS={
 canvasX:{...num('Translate X',0,-1920,1920,1,'px'),section:'transform',sample:'copy'},
 canvasY:{...num('Translate Y',0,-1080,1080,1,'px'),section:'transform',sample:'copy'},
 canvasScale:{...num('Scale',1,.1,4,.01,'×'),section:'transform',sample:'copy'},
 canvasRotation:{...num('Rotate',0,-360,360,1,'°'),section:'transform',sample:'copy'}
};
export const nativeTransforms=new Set(['shapes','path','svg','text','transform']);
REGISTRY.shapes.params.scale={...num('Scale',1,.1,4,.01,'×'),section:'transform',sample:'copy'};
for(const kind of ['shapes','path','svg','text'])for(const key of ['x','y','scale','rotation'])REGISTRY[kind].params[key].section='transform';
const shapeDefinitions=new Map();
export function nodeDefinition(node){
 const data=node?.data||node;if(!data)return {};
 let base=REGISTRY[data.kind]||{};
 if(data.kind==='inlet')base={...base,out:data.outputType||'shape'};
 if(data.kind==='group')base={...base,out:data.outputType||'shape',inputs:data.inputs||[],params:Object.fromEntries((data.exposed||[]).map(e=>[e.key,{...e.schema,label:e.label||e.schema.label}]))};
 if(base.out!=='shape'||nativeTransforms.has(data.kind))return base;
 if(data.kind!=='group'&&data.kind!=='inlet'&&shapeDefinitions.has(data.kind))return shapeDefinitions.get(data.kind);
 const result={...base,params:{...base.params,...CANVAS_PARAMS}};
 if(data.kind!=='group'&&data.kind!=='inlet')shapeDefinitions.set(data.kind,result);return result;
}
