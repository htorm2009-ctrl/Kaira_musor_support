async function fetchCatalog() {
  const response = await fetch('/api/catalog');
  if (!response.ok) throw new Error('Catalog request failed');
  return response.json();
}

async function startKaira() {
'use strict';
const {catalog,points,filters} = await fetchCatalog();
const {kilograms,tariff,cents,plan}=window.KairaLogic;
const $=id=>document.getElementById(id);
const known=new Map(catalog.map(item=>[item.id,item]));
const format=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:3});
const money=value=>format.format(value/100)+' сом';
const date=new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bishkek'});
const normalize=value=>value.toLowerCase().replaceAll('ё','е').trim();
const storage='kaira-list-v2';
let saved={};
try{saved=JSON.parse(localStorage.getItem(storage)||localStorage.getItem('kaira-list-v1')||'{}')||{};}catch{}
const selected=new Set((Array.isArray(saved.selected)?saved.selected:[]).filter(id=>known.has(id)));
const delivered=new Set((Array.isArray(saved.done)?saved.done:[]).filter(id=>selected.has(id)));
const quotes=Object.fromEntries([...selected].map(id=>[id,saved.quotes?.[id]&&typeof saved.quotes[id]==='object'?saved.quotes[id]:{}]));
const receipts=Array.isArray(saved.receipts)?saved.receipts.filter(entry=>entry?.id&&Number.isFinite(entry.time)&&Array.isArray(entry.lines)&&entry.lines.every(row=>known.has(row.id)&&Number.isFinite(row.weight)&&Number.isFinite(row.rate))):[];
let shown=Boolean(saved.shown&&selected.size);
let category='all';
let mode=saved.mode==='current'?'current':'short';
let dropIds=[];
const dialog=$('drop');
function remember(){
  try {localStorage.setItem(storage,JSON.stringify({selected:[...selected],done:[...delivered],quotes,mode,shown,receipts}));return true;}
  catch {return false;}
}
function e(tag,cls,value){
  const el=document.createElement(tag);
  if(cls) el.className=cls;
  if(value!==undefined) el.textContent=value;
  return el;
}
function button(cls,label){
  const el=e('button',cls,label);el.type='button';return el;
}
function source(label,url){
  const a=e('a','text-link',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function say(text){$('announcement').textContent=text;}
function focusAt(id){$(id).focus({preventScroll:true});$(id).scrollIntoView({block:'start'});}
function filtersView(){
  $('filters').replaceChildren(...Object.entries(filters).map(([id,label])=>{
    const b=button('btn filter',label);
    b.dataset.category=id;
    b.setAttribute('aria-pressed',String(id===category));
    return b;
  }));
}
function catalogView(){
  const words=normalize($('search').value).split(/\s+/);
  const visible=catalog.filter(item=>(category==='all'||item.category===category)&&words.every(word=>normalize([item.name,item.subtitle,item.keywords].join(' ')).includes(word)));
  $('items').replaceChildren(...visible.map(item=>{
    const row=button('item');
    row.dataset.item=item.id;
    row.setAttribute('aria-pressed',String(selected.has(item.id)));
    const mark=e('span','code',item.code);
    mark.style.setProperty('--swatch',item.color);
    mark.setAttribute('aria-hidden','true');
    const title=e('span');
    title.append(e('strong','',item.name),e('small','',item.subtitle));
    const add=e('span','plus',selected.has(item.id)?'✓':'+');
    add.setAttribute('aria-hidden','true');
    row.append(mark,title,add);
    return row;
  }));
  $('empty-search').hidden=Boolean(visible.length);
}
function decimal(label,id,field,value,drop=false){
  const wrapper=e('label','',label);
  const input=e('input');
  input.type='text';
  input.inputMode='decimal';
  input.autocomplete='off';
  input.maxLength=12;
  input.placeholder=drop?'0':'Не указан';
  input.value=value??'';
  input.dataset.id=id;
  input.dataset.field=field;
  wrapper.append(input);
  return wrapper;
}
function basketView(){
  $('nav-count').textContent=selected.size;
  $('nav-count').hidden=!selected.size;
  $('empty-basket').hidden=Boolean(selected.size);
  $('clear').hidden=!selected.size;
  $('make-plan').disabled=!selected.size;
  $('totals').hidden=!selected.size;
  $('basket').replaceChildren(...[...selected].map(id=>{
    const item=known.get(id);
    const quote=quotes[id]||{};
    const row=e('div','material-row');
    const header=e('div','material-head');
    const remove=button('remove','×');
    remove.setAttribute('aria-label','Убрать '+item.name.toLowerCase());
    remove.dataset.remove=id;
    header.append(e('h4','',item.name+(delivered.has(id)?' · сдано':'')));
    if(delivered.has(id)){
      const restore=button('text-link','Вернуть в план');
      restore.dataset.restore=id;
      header.append(restore);
    }
    header.append(remove);
    const fields=e('div','material-fields');
    fields.append(decimal('Вес, кг',id,'weight',quote.weight));
    if(item.paid) fields.append(decimal(quote.example?'Учебный тариф, сом/кг':'Тариф пункта, сом/кг',id,'rate',quote.rate));
    row.append(header,fields);
    return row;
  }));
  updateTotals();
}
function updateTotals(){
  let weight=0,total=0,count=0,hasWeight=false,example=false;
  for(const input of $('basket').querySelectorAll('input')) {
    const parser=input.dataset.field==='weight'?kilograms:tariff;
    input.setAttribute('aria-invalid',String(Number.isNaN(parser(input.value))));
  }
  for(const id of selected){
    const quote=quotes[id]||{};
    const kg=kilograms(quote.weight);
    const rate=tariff(quote.rate);
    if(kg!==null&&Number.isFinite(kg)){weight+=Math.round(kg*1000);hasWeight=true;}
    if(known.get(id).paid&&kg!==null&&rate!==null&&Number.isFinite(kg)&&Number.isFinite(rate)){
      count++;
      total+=cents(kg,rate);
      example ||= Boolean(quote.example);
    }
  }
  $('total-weight').textContent=hasWeight?format.format(weight/1000)+' кг':'—';
  $('total-money').textContent=count?money(total):'—';
  $('total-label').textContent=example?'С учебным тарифом':'По введённым тарифам';
  const warning=$('basket').querySelector('[aria-invalid=true]');
  const note=$('amount-note');
  note.hidden=!selected.size;
  note.textContent=warning?'Проверь числа. Вес вводится до 10 000 кг, тариф — до 100 000 сом/кг.'
    : example?'Итог включает условный тариф для показа.'
      :'Тариф можно ввести после уточнения у пункта. Итог предварительный.';
}
function availableIds(){return [...selected].filter(id=>!delivered.has(id));}
function getPlans(){const ids=availableIds();return {short:plan(ids,points,'short'),current:plan(ids,points,'current')};}
function countText(count,words){
  const end=count%10,last=count%100;
  return count+' '+(end===1&&last!==11?words[0]:end>=2&&end<=4&&(last<12||last>14)?words[1]:words[2]);
}
const stopCount=n=>countText(n,['остановка','остановки','остановок']);
function pointCard(point,items,interactive){
  const box=e('article','check-card');
  box.append(e('span','tag'+(point.archive?' tag-archive':''),point.label),e('h3','',point.name),e('p','',point.address));
  box.append(e('p','',point.note));
  const line=e('p','',point.payment);
  box.append(line);
  if(interactive){
    for(const id of items){
      const item=known.get(id);
      const label=e('label');
      const checked=e('input');
      checked.type='checkbox';
      checked.dataset.delivered=id;
      checked.setAttribute('aria-label','Отметить сдачу: '+item.name);
      const details=e('span','',item.name);
      details.append(e('small','',item.guide));
      label.append(checked,details);
      box.append(label);
    }
  }else box.append(e('p','',items.map(id=>known.get(id).name).join(' · ')));
  const links=e('div','point-links');
  if(point.map) links.append(source('Открыть карту',point.map));
  links.append(source(point.sourceLabel,point.source));
  box.append(links);
  return box;
}
function plansView(){
  shown=shown&&selected.size>0;
  $('plan').hidden=!shown;
  if(!shown) return;
  const ids=availableIds();
  const choices=getPlans();
  const switcher=$('plan-switch');
  switcher.replaceChildren(...[['short','Меньше остановок'],['current','Без архивных адресов']].map(([value,label])=>{
    const option=choices[value];
    const b=button('strategy');
    b.dataset.strategy=value;
    b.setAttribute('aria-pressed',String(value===mode));
    b.append(e('strong','',label),e('small','',stopCount(option.stops.length)+' · охват '+(ids.length-option.missing.length)+' из '+ids.length));
    return b;
  }));
  const current=choices[mode];
  $('plan-summary').replaceChildren(e('p','muted',!ids.length?'Все материалы отмечены как сданные.':current.stops.length?'Отмечай материалы после фактической сдачи. Перед поездкой сверь условия по источнику.':'По выбранным материалам пока нет подходящей точки в этом варианте.'));
  switcher.hidden=!ids.length;
  $('stops').replaceChildren(...current.stops.map(({point,items})=>pointCard(point,items,true)));
  $('missing').hidden=!current.missing.length;
  $('missing').textContent=current.missing.length?'Нужно уточнить отдельно: '+current.missing.map(id=>known.get(id).name.toLowerCase()).join(', ')+'.':'';
  $('start-drop').disabled=!ids.length;
  $('export-plan').disabled=!ids.length;
}
function directoryView(){
  const id=$('dir-item').value;
  const list=points.filter(point=>!id||point.accepts.includes(id));
  $('directory-list').replaceChildren(...list.map(point=>pointCard(point,point.accepts,false)));
  if(!list.length) $('directory-list').append(e('p','notice','В справочнике нет точки для этого материала. Уточни условия у местного специализированного пункта.'));
}
function refresh(){
  catalogView();basketView();plansView();remember();
}
function toggle(id){
  if(selected.has(id)){selected.delete(id);delivered.delete(id);delete quotes[id];say('Убрано: '+known.get(id).name);}
  else{selected.add(id);quotes[id]={};say('Добавлено: '+known.get(id).name);}
  refresh();
}
function download(filename,text){
  const blob=new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=e('a');
  a.href=url;a.download=filename;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function receiptTotal(lines){return lines.reduce((sum,row)=>sum+cents(row.weight,row.rate),0);}
function receiptsView(){
  $('receipt-empty').hidden=Boolean(receipts.length);
  $('receipt-list').replaceChildren(...receipts.map(receipt=>{
    const row=e('article','receipt');
    const info=e('div');
    info.append(e('strong','','Демо № '+receipt.id),e('small','',date.format(receipt.time)+' · '+money(receiptTotal(receipt.lines))));
    const b=button('btn neutral','Скачать');
    b.setAttribute('aria-label','Скачать учебную квитанцию № '+receipt.id);
    b.addEventListener('click',()=>{
      const content=receipt.lines.map(row=>known.get(row.id).name+' — '+format.format(row.weight)+' кг × '+format.format(row.rate)+' сом/кг = '+money(cents(row.weight,row.rate)));
      download('kaira-demo-'+receipt.id+'.txt',['КАЙРА. УЧЕБНАЯ КВИТАНЦИЯ № '+receipt.id,date.format(receipt.time),'','Учебные данные. Денежный перевод не производится.','',...content,'','Итого: '+money(receiptTotal(receipt.lines))].join('\n'));
    });
    row.append(info,b);
    return row;
  }));
}
function dropValues(check){
  const lines=[];
  let error=false;
  for(const row of $('drop-lines').querySelectorAll('.drop-row')){
    const fields=row.querySelectorAll('input');
    const kg=kilograms(fields[0].value);
    const rate=fields[1]?tariff(fields[1].value):0;
    const invalidWeight=Number.isNaN(kg)||(check&&kg===null);
    const invalidPrice=Number.isNaN(rate)||(check&&kg>0&&rate===null);
    fields[0].setAttribute('aria-invalid',String(invalidWeight));
    if(fields[1]) fields[1].setAttribute('aria-invalid',String(invalidPrice));
    error ||= invalidWeight||invalidPrice;
    if(Number.isFinite(kg)&&kg>0) lines.push({id:row.dataset.id,weight:kg,rate:Number.isFinite(rate)?rate:0});
  }
  $('drop-total').textContent=money(receiptTotal(lines));
  return {lines,error};
}
$('start-drop').addEventListener('click',()=>{
  dropIds=availableIds();
  if(!dropIds.length) return;
  $('drop-lines').replaceChildren(...dropIds.map(id=>{
    const item=known.get(id);
    const row=e('div','drop-row');
    row.dataset.id=id;
    row.append(e('h3','',item.name));
    const fields=e('div','drop-fields');
    const q=quotes[id]||{};
    fields.append(decimal('Принято, кг',id,'weight',Number.isFinite(kilograms(q.weight))?q.weight:'',true));
    if(item.paid) fields.append(decimal('Учебный тариф, сом/кг',id,'rate',Number.isFinite(tariff(q.rate))?q.rate:'',true));
    else fields.append(e('p','muted small','Учебный приём без оплаты'));
    row.append(fields);
    return row;
  }));
  $('drop-error').textContent='';
  dropValues(false);
  dialog.showModal();
  $('drop-lines').querySelector('input')?.focus();
});
$('drop-close').addEventListener('click',()=>dialog.close());
$('drop-lines').addEventListener('input',()=>{dropValues(false);$('drop-error').textContent='';});
$('drop-form').addEventListener('submit',event=>{
  event.preventDefault();
  const {lines,error}=dropValues(true);
  if(error||!lines.length){
    $('drop-error').textContent=error?'Укажи вес для всех строк (0, если не приняли) и тариф для принятого сырья.':'Укажи положительный вес хотя бы для одного материала.';
    $('drop-lines').querySelector('[aria-invalid=true]')?.focus();
    return;
  }
  const time=Date.now();
  const id=time.toString(36).toUpperCase()+'-'+String(receipts.length+1).padStart(2,'0');
  receipts.unshift({id,time,lines});
  const persisted=remember();
  receiptsView();
  dialog.close();
  say(persisted?'Учебная квитанция создана.':'Учебная квитанция создана и доступна до закрытия вкладки.');
  focusAt('receipts-title');
});
$('search').addEventListener('input',catalogView);
$('filters').addEventListener('click',event=>{
  const target=event.target.closest('[data-category]');
  if(!target)return;
  category=target.dataset.category;
  filtersView();catalogView();
  $('filters').querySelector('[data-category="'+category+'"]').focus({preventScroll:true});
});
$('items').addEventListener('click',event=>{
  const target=event.target.closest('button[data-item]');
  if(!target)return;
  const id=target.dataset.item;
  toggle(id);
  $('items').querySelector('[data-item="'+id+'"]')?.focus({preventScroll:true});
});
$('basket').addEventListener('click',event=>{
  const target=event.target.closest('button[data-remove]');
  if(!target)return;
  const index=[...$('basket').querySelectorAll('button')].indexOf(target);
  toggle(target.dataset.remove);
  const controls=$('basket').querySelectorAll('button');
  (controls[Math.min(index,controls.length-1)]||$('search')).focus({preventScroll:true});
});
$('basket').addEventListener('input',event=>{
  const {id,field}=event.target.dataset;
  if(!id||!field)return;
  quotes[id] ||= {};
  quotes[id][field]=event.target.value;
  if(field==='rate'&&quotes[id].example){
    quotes[id].example=false;
    event.target.labels[0].firstChild.textContent='Тариф пункта, сом/кг';
  }
  updateTotals();remember();
});
$('clear').addEventListener('click',()=>{
  for(const id of selected) delete quotes[id];
  selected.clear();delivered.clear();shown=false;
  refresh();$('search').focus({preventScroll:true});say('Партия очищена.');
});
$('sample').addEventListener('click',()=>{
  for(const [id,weight,rate] of [['paper','4','8'],['pet','2,5','12'],['batteries','0,15','']]){
    if(selected.has(id)) continue;
    selected.add(id);
    quotes[id]={weight,rate,example:Boolean(rate)};
  }
  shown=true;mode='short';refresh();
  focusAt('plan-title');
});
$('make-plan').addEventListener('click',()=>{shown=true;plansView();remember();focusAt('plan-title');});
$('plan-switch').addEventListener('click',event=>{
  const target=event.target.closest('[data-strategy]');
  if(!target)return;
  mode=target.dataset.strategy;plansView();remember();
  $('plan-switch').querySelector('[data-strategy="'+mode+'"]').focus({preventScroll:true});
});
$('stops').addEventListener('change',event=>{
  const id=event.target.dataset.delivered;
  if(!id||!event.target.checked)return;
  delivered.add(id);
  say('Отмечено как сдано: '+known.get(id).name+'. Убрать отметку можно в партии.');
  refresh();
  $('plan-title').focus({preventScroll:true});
});
$('basket').addEventListener('click',event=>{
  const restore=event.target.closest('button[data-restore]');
  if(!restore)return;
  delivered.delete(restore.dataset.restore);
  refresh();
  $('basket-title').focus({preventScroll:true});
});
$('export-plan').addEventListener('click',()=>{
  const result=getPlans()[mode];
  const parts=['КАЙРА · ПЛАН СДАЧИ','Перед поездкой уточни часы работы и условия приёма.',''];
  for(const {point,items} of result.stops){
    parts.push(point.name+' — '+point.address,point.label,point.source);
    for(const id of items){
      const kg=kilograms(quotes[id]?.weight);
      parts.push('• '+known.get(id).name+(Number.isFinite(kg)?' · '+format.format(kg)+' кг':''));
    }
    parts.push('');
  }
  if(result.missing.length) parts.push('Уточнить отдельно: '+result.missing.map(id=>known.get(id).name).join(', '));
  download('kaira-plan.txt',parts.join('\n'));
});
for(const item of catalog) $('dir-item').add(new Option(item.name,item.id));
$('dir-item').addEventListener('change',directoryView);
filtersView();catalogView();basketView();plansView();directoryView();receiptsView();
$('catalog-status').hidden = true;
$('sample').disabled = false;
}

startKaira().catch(() => {
  document.getElementById('catalog-status').textContent =
    'Каталог недоступен. Обнови страницу, чтобы попробовать снова.';
});
