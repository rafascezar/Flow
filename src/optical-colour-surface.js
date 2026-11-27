import {sampleColour} from './colour.js';
import {shapeContext} from './signals.js';
// Colour is composed after the established Optical shader has finished.
export function opticalColourSurface(engine,layer,time,width,height){
 if(engine.cpu||layer.kind!=='optical'||!layer.palette.modern||layer.palette.projection==='contour')return engine.canvas;
 const surface=document.createElement('canvas');surface.width=width;surface.height=height;
 const c=surface.getContext('2d'),paint=document.createElement('canvas');paint.width=128;paint.height=72;
 const p=paint.getContext('2d'),pixels=p.createImageData(128,72),context=shapeContext(layer.shapes[0]||{},time);
 for(let y=0;y<72;y++)for(let x=0;x<128;x++){context.position=[x/127*1920,y/71*1080];const rgb=sampleColour(layer.palette,context,layer.params.speed||0),k=(y*128+x)*4;pixels.data.set([...rgb,255],k);}
 p.putImageData(pixels,0,0);c.drawImage(engine.canvas,0,0);c.globalCompositeOperation='multiply';c.drawImage(paint,0,0,width,height);c.globalCompositeOperation='destination-in';c.drawImage(engine.canvas,0,0);return surface;
}
