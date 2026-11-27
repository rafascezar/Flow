// Unconnected controls are uniform even when their values change with time.
export function uniformDriverValues(layer,values,context){
 const bound=o=>Object.keys(o?.bindings||{}).length>0;
 if(bound(layer)||layer.field||bound(layer.material)||layer.material?.mask||(layer.effects||[]).some(e=>bound(e)||e.mask||e.time))return null;
 return values.map(value=>value(context));
}
