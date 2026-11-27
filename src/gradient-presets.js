// Stops only: applying a palette preserves the user's mapping, angle and animation.
export const GRADIENT_PRESETS = [
 ['Electric',['#060c42','#1536d8','#278cff','#b8f4ff']],
 ['Aurora',['#120b39','#6545d9','#29c8bd','#d7ffd4']],
 ['Afterglow',['#26184c','#a3378a','#ff735a','#ffdaa1']],
 ['Ember',['#260d16','#ab223b','#ff6a24','#ffe8a3']],
 ['Acid',['#163c2c','#66a721','#d5f24b','#f7ffd4']],
 ['Lagoon',['#042f46','#087f9c','#52d8c6','#e2fff1']],
 ['Candy',['#6644d7','#bc8df2','#f9b9da','#ffe1b3']],
 ['Dusk',['#192844','#526783','#ba929e','#f3c6b1']],
 ['Porcelain',['#818998','#c9ced6','#f5f2e9','#ffffff']],
 ['Chrome',['#202934','#a4b3c5','#f7fcff','#5c6979','#d9e7f2']],
 ['Champagne',['#504332','#b49c72','#fff1c6','#ad8b58','#ecdbb5']],
 ['Prism',['#7054df','#6bdbe0','#f2f5cf','#f1a4cf','#7956d7']],
].map(([name,colours])=>({name,stops:colours.map((colour,i)=>({colour,position:i/(colours.length-1),opacity:1}))}));
