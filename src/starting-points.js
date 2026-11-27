import definitions from './liquid-starting-points.json' with {type:'json'};
import paths from './playstation-paths.json' with {type:'json'};
import {newNode,connect,cleanGraph} from './model.js';
export {STARTING_POINTS} from './starting-point-catalog.js';
export function startingPoint(id){
 if(id==='horizon-light')return horizonStudy();
 const definition=definitions.find(s=>s.id===id);if(!definition)throw new Error('Unknown starting point.');
 const v=definition.values,palette=definition.palette;
 let g={version:1,name:definition.name+' · PS',duration:12,nodes:[],edges:[],preview:'output'};
 const add=(kind,id,x,y,params={})=>{const n=newNode(kind,{x,y},id);Object.assign(n.data.params,params);g.nodes.push(n);return n;};
 const wire=(source,target,targetHandle)=>{g=connect(g,{source,target,targetHandle});};
 const svg=add('svg','graphic',0,0,{scale:1080*.57/700});svg.data.label='PlayStation SVG';svg.data.paths=structuredClone(paths);
 add('colour','colour',0,240,{mode:palette.gradientType||'linear',projection:'contour',angle:palette.gradientAngle??90,gradientScale:1.85,gradientSmooth:.65,stops:palette.stops.map(([colour,position])=>({colour,position})),repeat:'clamp'});
 const fluid=add('fluid','fluid',340,0,{background:palette.background,resolution:'512',sourceDetail:'2048',speed:0});
 for(const key of Object.keys(fluid.data.params))if(v[key]!==undefined)fluid.data.params[key]=v[key];
 if(v.glowStrength!==undefined)fluid.data.params.glow=v.glowStrength;
 wire('graphic','fluid','shape');wire('colour','fluid','palette');
 if(v.venetian){add('venetian','ribs',0,480,{amount:v.effectAmount,slats:v.effectSlats,angle:v.effectAngle,depth:v.effectDepth,softness:v.effectSoftness,timeDisplacement:v.effectTimeDisplacement||0,speed:0});wire('ribs','fluid','effects');}
 if(v.fieldsEnabled){add('box','region',-260,460,{x:35,y:50,width:60,height:50,falloff:.65});for(const key of ['emission','turbulence']){add('math','mask-'+key,0,key==='emission'?470:700,{operation:'multiply',a:v[key]??fluid.data.params[key],b:1});wire('region','mask-'+key,'b');wire('mask-'+key,'fluid','param:'+key);}}
 add('output','output',690,0);wire('fluid','output','image');return cleanGraph(g);
}

export function horizonStudy(){let g={version:1,name:'Prismatic horizon',duration:12,nodes:[],edges:[],preview:'output'};const add=(kind,id,x,y,params,label)=>{const n=newNode(kind,{x,y},id);Object.assign(n.data.params,params);n.data.label=label;g.nodes.push(n);};
 const stops=colours=>colours.map(([colour,position])=>({colour,position}));
 add('colour','blue-colour',0,0,{mode:'linear',interpolation:'smooth',stops:stops([['#c7efff',0],['#75b4ff',.06],['#1355ee',.28],['#10245a',.75],['#050619',1]])},'Blue · ice light');
 add('lightFan','blue-fan',320,0,{x:0,y:53,spread:85,reach:160,intensity:1.05,reflection:.72,speed:.07,horizonSpeed:.11},'Blue fan · up / down');
 add('colour','rose-colour',0,300,{mode:'linear',interpolation:'smooth',stops:stops([['#fff2db',0],['#ffce92',.09],['#f68cca',.25],['#bf51c9',.6],['#684b9c',.86],['#080617',1]])},'Rose · amber light');
 add('lightFan','rose-fan',650,0,{x:44,y:53,spread:55,reach:190,intensity:1.2,reflection:.63,speed:.065,horizonSpeed:.11},'Rose fan · up / down');
 add('output','output',980,0,{},'Output');for(const [source,target,targetHandle]of [['blue-colour','blue-fan','palette'],['rose-colour','rose-fan','palette'],['blue-fan','rose-fan','background'],['rose-fan','output','image']])g=connect(g,{source,target,targetHandle});return cleanGraph(g);}
