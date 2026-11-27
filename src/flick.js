// Screen pixels, independent of zoom. Require substantial travel and speed,
// so a tiny pointer spike or a long ordinary drag does not count as a flick.
export function createFlickDetector(){
 let samples=[],fired=false;
 return {reset(){samples=[];fired=false;},push(x,y,time){
  if(fired)return false;
  samples.push({x,y,time});samples=samples.filter(p=>time-p.time<=140);
  for(const start of samples){const dt=time-start.time,distance=Math.hypot(x-start.x,y-start.y);if(dt>=24&&distance>=100&&distance/dt>=1.5){fired=true;return true;}}
  return false;
 }};
}
