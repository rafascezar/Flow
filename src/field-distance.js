export function shapeDistance(shapes,p){
 let nearest=Infinity,normal=[1,0];const groups=new Map();
 for(const shape of shapes){const a=shape.points;if(a.length<2)continue;let winding=0,crossings=0;
  for(let i=0,j=a.length-1;i<a.length;j=i++){const u=a[j],v=a[i];if(!shape.closed)continue;const cross=(v[0]-u[0])*(p[1]-u[1])-(p[0]-u[0])*(v[1]-u[1]);if(u[1]<=p[1]&&v[1]>p[1]&&cross>0)winding++;if(u[1]>p[1]&&v[1]<=p[1]&&cross<0)winding--;if((u[1]>p[1])!==(v[1]>p[1])&&p[0]<(v[0]-u[0])*(p[1]-u[1])/(v[1]-u[1])+u[0])crossings++;}
  if(shape.closed&&shape.fill!==false){const key=(shape.objectInstance||shape.instance||'source')+':'+(shape.fillRule||'nonzero'),group=groups.get(key)||{winding:0,crossings:0,even:shape.fillRule==='evenodd'};group.winding+=winding;group.crossings+=crossings;groups.set(key,group);}
  const end=shape.closed?a.length:a.length-1;for(let i=0;i<end;i++){const u=a[i],v=a[(i+1)%a.length],dx=v[0]-u[0],dy=v[1]-u[1],t=Math.max(0,Math.min(1,((p[0]-u[0])*dx+(p[1]-u[1])*dy)/(dx*dx+dy*dy||1))),x=p[0]-u[0]-t*dx,y=p[1]-u[1]-t*dy,d=Math.hypot(x,y)-(shape.fill===false?(shape.width||1)/2:0);if(d<nearest){nearest=d;const l=Math.hypot(x,y)||1;normal=[x/l,y/l];}}
 }
 const inside=[...groups.values()].some(g=>g.even?g.crossings%2!==0:g.winding!==0);if(inside)normal=normal.map(v=>-v);return {distance:inside?-nearest:nearest,normal};
}
