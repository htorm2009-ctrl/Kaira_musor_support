(() => {
'use strict';
function number(value,max,precision) {
  const plain=String(value??'').trim().replace(',','.');
  if (!plain) return null;
  const syntax=new RegExp('^(?:[0-9]+(?:\\.[0-9]{0,'+precision+'})?|\\.[0-9]{1,'+precision+'})$');
  if(!syntax.test(plain)) return NaN;
  const parsed=Number(plain);
  return parsed<=max?parsed:NaN;
}
const kilograms = value => number(value,10000,3);
const tariff = value => number(value,100000,2);
const cents = (weight,price) => Math.round(Math.round(weight*1000)*Math.round(price*100)/1000);
function plan(ids,points,mode) {
  const eligible=points.filter(point=>mode==='short'||!point.archive);
  const states=new Map([[0,{stops:[],archive:0,score:0}]]);
  let coverage=0;
  for(const point of eligible) {
    const mask=ids.reduce((bits,id,index)=>point.accepts.includes(id)?bits|(1<<index):bits,0);
    if (!mask) continue;
    coverage|=mask;
    for(const [covered,prev] of [...states]) {
      const next=covered|mask;
      if(next===covered) continue;
      const candidate={stops:[...prev.stops,point],archive:prev.archive+Number(point.archive),score:prev.score+point.priority};
      const current=states.get(next);
      if (!current || candidate.stops.length<current.stops.length ||
          (candidate.stops.length===current.stops.length && (candidate.archive<current.archive ||
            (candidate.archive===current.archive&&candidate.score>current.score)))) states.set(next,candidate);
    }
  }
  const remaining=new Set(ids);
  const stops=states.get(coverage).stops.map(point=>{
    const items=ids.filter(id=>remaining.has(id)&&point.accepts.includes(id));
    items.forEach(id=>remaining.delete(id));
    return {point,items};
  });
  return {stops,missing:[...remaining]};
}
window.KairaLogic={kilograms,tariff,cents,plan};
})();