const get = id => document.getElementById(id);
const colors = ['#ff9998','#4e769e','#79716e','#87bcb8','#579b49','#91d17e','#fa8f28','#e35859','#ffbd78','#efcb59','#438e8b','#b59830','#b3aaa4','#9cc8e5'];
const heat = ['#ad5d46','#f0b74d','#e7c34b','#e3c448','#cbbe4d','#a5b652','#80a263','#659c76','#529482'];
const fmt = new Intl.NumberFormat('zh-TW',{maximumFractionDigits:2});
const selection = {major:null, subgroup:null};
let data = years[get('year').value] ?? years['114'];
const specs = {pie:[0,1],tree:[2,3],bars:[4,5],vendor:[7,7]};
const pages = {
  overview:{left:'tree',right:'bars',tree:'藥理／治療分類（ATC 3 碼）',bars:'藥品次分類（ATC 5 碼）',label:'ATC前五碼英文名稱'},
  'atc-vendor':{left:'tree',right:'vendor',tree:'藥理／治療分類（ATC 3 碼）',bars:'各藥商申報量排行',label:'藥商名稱'},
  'vendor-atc':{left:'vendor',right:'bars',tree:'藥商申報量分布',bars:'藥品次分類（ATC 5 碼）',label:'ATC前五碼英文名稱'}
};
let page=pages.overview;
let selectedTile=null;
let sexView='total';
const sexButtons=document.querySelectorAll('[data-sex]');
function updateMetric(){
  const year=get('year').value;
  const metric=page===pages.overview?sexView:'total';
  data=metric==='male'||metric==='female'
    ?sexYears[year].map(r=>[...r.slice(0,6),r[metric==='male'?6:7]])
    :years[year];
  const label={total:'合計',male:'男性',female:'女性',compare:'男性與女性'}[metric];
  get('period').textContent=`民國 ${year} 年 1–12 月 · 含包裹支付的醫令量${label}`;
  document.querySelector('.axis-title').textContent='含包裹支付的醫令量'+label;
  const comparing=metric==='compare';
  get('dashboard').hidden=comparing;
  get('comparison').hidden=!comparing;
}
function renderComparison(){
  const groups=new Map();
  for(const row of sexYears[get('year').value]){
    const item=groups.get(row[2])??{code:row[2],label:row[3],male:0,female:0};
    item.male+=row[6];
    item.female+=row[7];
    groups.set(item.code,item);
  }
  const items=[...groups.values()].sort((a,b)=>b.male-a.male||a.code.localeCompare(b.code));
  const max=Math.max(1,...items.flatMap(d=>[d.male,d.female]));
  get('comparison-list').innerHTML=items.map(d=>`<div class="comparison-group"><div class="comparison-name">${escape(d.label)} <small>${escape(d.code)}</small></div><div>${[['male','男性'],['female','女性']].map(([key,label])=>{
    const detail=caption({codes:new Set([d.code]),label:d.label})+' '+label+'：'+fmt.format(d[key]);
    return `<div class="comparison-row" data-tip="${escape(detail)}"><span>${label}</span><div class="track"><div class="comparison-fill ${key}" style="width:${d[key]/max*100}%"></div></div><span class="comparison-value">${fmt.format(d[key])}</span></div>`;
  }).join('')}</div></div>`).join('');
  get('reset').hidden=true;
}


function group(rows, chart) {
  const [code,label] = specs[chart];
  const groups = new Map();
  for (const row of rows) {
    const key = chart === 'bars' ? row[label] : row[code];
    const item = groups.get(key) ?? {code:key,label:row[label] || (chart==='vendor'?'未填藥商':'未分類'),total:0,codes:new Set()};
    item.total += row[6];
    if(chart!=='vendor')item.codes.add(row[code]);
    groups.set(key,item);
  }
  return [...groups.values()].filter(item => item.total > 0).sort((a,b) => b.total-a.total || a.code.localeCompare(b.code));
}
const pieColors = new Map(group(years['114'],'pie').map((d,i) => [d.code,colors[i]]));
const escape = value => String(value).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const caption = d => [[...d.codes].filter(Boolean).sort().join('、'),d.label].filter(Boolean).join(' ');
const tipText = d => caption(d)+'\n'+(page===pages.overview?{male:'含包裹支付的醫令量男性',female:'含包裹支付的醫令量女性'}[sexView]??'含包裹支付的醫令量合計':'含包裹支付的醫令量合計')+'：'+fmt.format(d.total);
function attributes(d) {
  return `data-code="${escape(d.code)}" data-tip="${escape(tipText(d))}" aria-label="${escape(tipText(d))}"`;
}
function state(d, filter, chart) {
  return filter?.chart === chart ? (filter.code === d.code ? 'active':'muted') : '';
}
const point = angle => [100+96*Math.cos(angle),100+96*Math.sin(angle)];
function pie(items,filter) {
  let start = -Math.PI/2;
  const total=items.reduce((sum,d)=>sum+d.total,0);
  get('pie').innerHTML=items.map(d=>{
    const span=d.total/total*2*Math.PI;
    const end=start+span;
    const path=items.length===1?'M100 4a96 96 0 1 1 0 192a96 96 0 1 1 0 -192':`M100 100 L${point(start).join(' ')} A96 96 0 ${span>Math.PI?1:0} 1 ${point(end).join(' ')} Z`;
    start=end;
    return `<path d="${path}" fill="${pieColors.get(d.code)}" class="${state(d,filter,'pie')}" role="button" tabindex="0" ${attributes(d)} />`;
  }).join('');
  const legendItems=[...items,...group(data,'pie').filter(d=>!items.some(item=>item.code===d.code))];
  get('legend').innerHTML=legendItems.map(d=>`<button class="legend-item ${state(d,filter,'pie')}" ${items.some(item=>item.code===d.code)?attributes(d):'style="visibility:hidden" disabled aria-hidden="true"'}><span class="swatch" style="background:${pieColors.get(d.code)}"></span><span>${escape(d.label)}</span></button>`).join('');
}
function layout(items,width,height) {
  const scale=width*height/items.reduce((sum,d)=>sum+d.total,0);
  const pending=items.map(d=>({...d,area:d.total*scale}));
  const output=[];
  let x=0,y=0,w=width,h=height;
  const score=(row,side)=>{
    const sum=row.reduce((s,d)=>s+d.area,0);
    return Math.max(side*side*row[0].area/(sum*sum),sum*sum/(side*side*row.at(-1).area));
  };
  while(pending.length){
    const horizontal=w<h;
    const side=horizontal?w:h;
    const row=[pending.shift()];
    while(pending.length && score([...row,pending[0]],side)<=score(row,side)) row.push(pending.shift());
    const thickness=row.reduce((s,d)=>s+d.area,0)/side;
    let offset=0;
    for(const d of row){
      const breadth=d.area/thickness;
      output.push({...d,x:horizontal?x+offset:x,y:horizontal?y:y+offset,w:horizontal?breadth:thickness,h:horizontal?thickness:breadth});
      offset+=breadth;
    }
    if(horizontal){y+=thickness;h-=thickness;}else{x+=thickness;w-=thickness;}
  }
  return output;
}
function treeColor(rank,count) {
  // Spread colors across the larger, visible tiles in the long vendor ranking.
  const fraction=page.left==='vendor' ? Math.log1p(rank)/Math.log(Math.max(2,count)) : rank/Math.max(1,count-1);
  const position=fraction*(heat.length-1);
  const index=Math.floor(position);
  const rgb=color=>color.slice(1).match(/../g).map(x=>parseInt(x,16));
  const from=rgb(heat[index]), to=rgb(heat[Math.min(index+1,heat.length-1)]);
  const channels=from.map((value,i)=>Math.round(value+(to[i]-value)*(position-index)));
  const luminance=channels.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
    .reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
  const color=index===0&&channels[1]<=136||luminance<.179?'#fff':'#20231b';
  return {fill:'rgb('+channels.join(',')+')',color};
}
function tree(items,filter) {
  const el=get('tree'), w=el.clientWidth||480,h=el.clientHeight||320;
  el.innerHTML=layout(items,w,h).map((d,i)=>{const color=treeColor(i,items.length);return `<button class="tile ${state(d,filter,'tree')}" ${attributes(d)} style="left:${d.x/w*100}%;top:${d.y/h*100}%;width:${d.w/w*100}%;height:${d.h/h*100}%;--fill:${color.fill};color:${color.color}">${d.w>78&&d.h>40?`<span>${escape(d.label)}</span>`:''}</button>`;}).join('');
}
function bars(items, color) {
  const max=items[0]?.total||0;
  const magnitude=10**Math.floor(Math.log10(max/4||1));
  const step=([1,2,2.5,5,10].find(n=>n*magnitude>=max/4)||1)*magnitude;
  const limit=step*4;
  get('bars').innerHTML=items.map(d=>`<div class="bar" data-tip="${escape(tipText(d))}"><span class="bar-label">${escape(d.label)}</span><div class="track"><div class="fill" style="width:${d.total/limit*100}%;background:${color}"></div></div></div>`).join('');
  get('bars').scrollTop=0;
  get('axis').innerHTML=[0,1,2,3,4].map(i=>`<span>${fmt.format(i*step/1e6)}M</span>`).join('');
}
function render(force=false) {
  renderReimbursement();
  if(get('year').value==='trend'){renderTrend();return;}
  if(page===pages.overview&&sexView==='compare'){renderComparison();return;}
  if(page!==pages.overview){
    const rows=vendorYears[get('year').value];
    const filter=selectedTile===null?null:{chart:'tree',code:selectedTile};
    const detail=filter?rows.filter(row=>row[specs[page.left][0]]===selectedTile):rows;
    const el=get('tree');
    const items=group(rows,page.left);
    const key=JSON.stringify([items,filter]);
    if(force||el.dataset.rendered!==key){tree(items,filter);el.dataset.rendered=key;}
    bars(group(detail,page.right),'#000');
    get('reset').hidden=!filter;
    return;
  }
  const majorRows=selection.major?data.filter(r=>r[0]===selection.major):data;
  const detailRows=selection.subgroup?majorRows.filter(r=>r[2]===selection.subgroup):majorRows;
  const pieRows=selection.subgroup?detailRows:data;
  const pieFilter=selection.major&&!selection.subgroup?{chart:'pie',code:selection.major}:null;
  const treeFilter=selection.subgroup?{chart:'tree',code:selection.subgroup}:null;
  const views=[['pie',pie,group(pieRows,'pie'),pieFilter],['tree',tree,group(majorRows,'tree'),treeFilter]];
  for(const [chart,draw,items,filter] of views){
    const el=get(chart);
    const key=JSON.stringify([items,filter]);
    if(force||el.dataset.rendered!==key){
      draw(items,filter);
      el.dataset.rendered=key;
    }
  }
  const major = selection.major ?? selection.subgroup?.[0];
  bars(group(detailRows,'bars'),pieColors.get(major) ?? '#000');
  get('reset').hidden=!selection.major&&!selection.subgroup;
}
function select(chart,code){
  if(page!==pages.overview){
    selectedTile=selectedTile===code?null:code;
    render();
    return;
  }
  if(chart==='pie'){
    if(selection.subgroup && selection.major===code){
      selection.subgroup=null;
    }else{
      selection.major=selection.major===code?null:code;
      selection.subgroup=null;
    }
  }else if(selection.subgroup===code){
    selection.subgroup=null;
  }else{
    selection.subgroup=code;
  }
  render();
}
for(const chart of ['pie','tree']){
  const panel=get(chart+'-panel');
  function activate(event){
    const mark=event.target.closest('[data-code]');
    if(mark)select(chart,mark.dataset.code);
  }
  panel.addEventListener('click',activate);
  panel.addEventListener('keydown',event=>{
    if(event.target.tagName.toLowerCase()==='path'&&['Enter',' '].includes(event.key)){event.preventDefault();activate(event);}
  });
}
function reset(){selection.major=null;selection.subgroup=null;selectedTile=null;render();}
const viewButtons=document.querySelectorAll('[data-view]');
for(const button of viewButtons)button.addEventListener('click',()=>{
  const comparing=button.dataset.view==='compare';
  if(comparing || sexView==='compare'){
    sexView=comparing?'compare':'total';
    for(const sexButton of sexButtons)sexButton.setAttribute('aria-pressed',String(sexButton.dataset.sex===sexView));
  }
  page=comparing?pages.overview:pages[button.dataset.view];
  const overview=page===pages.overview;
  get('dashboard').classList.toggle('two-panel',!overview);
  get('pie-panel').hidden=!overview;
  get('sex-views').hidden=!overview||comparing;
  updateMetric();
  get('tree-title').textContent=page.tree;
  get('bars-title').textContent=page.bars;
  get('bars-label').textContent=page.label;
  get('tree').setAttribute('aria-label',page.tree+'樹狀圖');
  get('bars').setAttribute('aria-label',page.bars+'，可捲動');
  for(const other of viewButtons)other.setAttribute('aria-pressed',String(other===button));
  get('tree').dataset.rendered='';
  get('tip').hidden=true;
  reset();
});
get('reset').addEventListener('click',reset);
for(const button of sexButtons)button.addEventListener('click',()=>{
  sexView=button.dataset.sex;
  for(const other of sexButtons)other.setAttribute('aria-pressed',String(other===button));
  updateMetric();
  get('tip').hidden=true;
  reset();
});
let trendLevel='pie';
const trendButtons=document.querySelectorAll('[data-trend]');
for(const button of trendButtons)button.addEventListener('click',()=>{
  trendLevel=button.dataset.trend;
  for(const other of trendButtons)other.setAttribute('aria-pressed',String(other===button));
  renderTrend();
});
function changeYear(){
  const trending=get('year').value==='trend';
  get('trends').hidden=!trending;
  get('annual-views').hidden=trending;
  get('annual-summary').hidden=trending;
  get('sex-views').hidden=trending||page!==pages.overview||sexView==='compare';
  get('tip').hidden=true;
  if(trending){
    get('dashboard').hidden=true;
    get('comparison').hidden=true;
    renderTrend();
    return;
  }
  updateMetric();
  reset();
}
get('year').addEventListener('change',changeYear);

function renderTrend(){
  renderReimbursement();
  const isAlluvial=trendLevel==='alluvial';
  get('alluvial').hidden=!isAlluvial;
  get('trend-layout').hidden=isAlluvial;
  get('trend-plot').hidden=isAlluvial;
  get('trend-totals').hidden=isAlluvial;
  if(isAlluvial){
    get('trend-title').textContent='111–114 年申報量｜ATC 3 碼 × 性別 × 藥商';
    renderAlluvial();
    return;
  }
  const labels={pie:'ATC 1 碼大分類',tree:'ATC 3 碼藥理／治療分類',bars:'ATC 5 碼次分類',vendor:'各藥商',sex:'男女'};
  get('trend-title').textContent=labels[trendLevel]+'申報量趨勢';
  const annual=Object.keys(years).sort();
  const totals=annual.map(year=>years[year].reduce((sum,row)=>sum+row[6],0));
  const growthNumber=new Intl.NumberFormat('zh-TW',{minimumFractionDigits:2,maximumFractionDigits:2});
  get('trend-growth-body').innerHTML=annual.map((year,i)=>{
    const previous=totals[i-1], increase=i?totals[i]-previous:null;
    return '<tr><th scope="row">'+year+' 年</th><td>'+growthNumber.format(totals[i]/1e8)+'</td><td>'+(increase===null?'—':(increase>=0?'+':'')+growthNumber.format(increase/1e8))+'</td><td class="growth-rate">'+(increase===null?'—':(increase>=0?'+':'')+growthNumber.format(increase/previous*100)+'%')+'</td></tr>';
  }).join('');

  const series=new Map();
  if(trendLevel!=='sex')annual.forEach((year,index)=>{
    for(const item of group(trendLevel==='vendor'?vendorYears[year]:years[year],trendLevel)){
      const entry=series.get(item.code)??{...item,values:Array(annual.length).fill(0)};
      entry.values[index]=item.total;
      series.set(item.code,entry);
    }
  });
  const sum=values=>values.reduce((a,b)=>a+b,0);
  const ranked=[...series.values()].sort((a,b)=>sum(b.values)-sum(a.values)||a.code.localeCompare(b.code));
  const layers=trendLevel==='sex'?[['男性',6,'#89b8d6'],['女性',7,'#ffad9e']].map(([label,column,fill])=>({
    label,fill,values:annual.map(year=>sum(sexYears[year].map(row=>row[column])))
  })):ranked;
  const svg=get('trend-chart');
  const width=Math.max(320,svg.clientWidth||1000),height=Math.max(360,svg.clientHeight||500);
  const left=57,right=16,top=33,bottom=height-44;
  const limit=Math.ceil(Math.max(...totals)/5e9)*5e9;
  const x=i=>left+i*(width-left-right)/(annual.length-1);
  const y=value=>bottom-value/limit*(bottom-top);
  const points=values=>values.map((v,i)=>x(i)+','+y(v)).join(' ');
  const cumulative=Array(annual.length).fill(0);
  const areas=layers.map((item,rank)=>{
    const base=points(cumulative).split(' ').reverse().join(' ');
    item.values.forEach((value,i)=>cumulative[i]+=value);
    const details=[item.label,...annual.map((year,i)=>year+' 年：'+fmt.format(item.values[i]))].join('\n');
    const hue=120*Math.log1p(rank)/Math.log(Math.max(2,ranked.length));
    return `<polygon points="${points(cumulative)} ${base}" fill="${item.fill??`hsl(${hue} 52% 53%)`}" data-tip="${escape(details)}"><title>${escape(details)}</title></polygon>`;
  }).join('');
  const grid=Array.from({length:6},(_,i)=>{
    const v=limit*i/5, py=y(v);
    return `<line x1="${left}" x2="${width-right}" y1="${py}" y2="${py}" stroke="#d8dedb"/><text x="${left-8}" y="${py+4}" text-anchor="end">${fmt.format(v/1e8)}</text>`;
  }).join('');
  svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
  svg.innerHTML=`<text x="4" y="17">申報量（億）</text>${grid}${areas}<polyline points="${points(totals)}" fill="none" stroke="#1d262d" stroke-width="3" pointer-events="none"/>`+
    annual.map((year,i)=>`<circle cx="${x(i)}" cy="${y(totals[i])}" r="5" fill="#1d262d" stroke="#fff" data-tip="${year} 年總量：${fmt.format(totals[i])}"/><text x="${x(i)}" y="${bottom+26}" text-anchor="${i===0?'start':i===annual.length-1?'end':'middle'}">${year} 年</text>`).join('');
  get('trend-totals').innerHTML='<strong>四年總申報量</strong>'+annual.map((year,i)=>`<span>${year} 年 <b>${fmt.format(totals[i])}</b></span>`).join('');
}

document.addEventListener('keydown',event=>{if(event.key==='Escape')reset();});
document.addEventListener('pointermove',event=>{
  const tip=get('tip'), target=event.target.closest('[data-tip]');
  tip.hidden=!target||event.pointerType==='touch';
  if(!tip.hidden){
    tip.textContent=target.dataset.tip;
    tip.style.left=Math.max(0,Math.min(event.clientX+14,innerWidth-tip.offsetWidth-8))+'px';
    tip.style.top=Math.max(0,Math.min(event.clientY+16,innerHeight-tip.offsetHeight-8))+'px';
  }
});
window.addEventListener('resize',()=>render(true));
changeYear();

function renderReimbursement(){
  const panel=get('reimbursement');
  const code=selection.subgroup??selection.major;
  panel.hidden=get('year').value==='trend'||page!==pages.overview||sexView==='compare'||!code;
  if(panel.hidden)return;
  const name=data.find(row=>row[selection.subgroup?2:0]===code)?.[selection.subgroup?3:1]??code;
  const overrides={A:[7,5],N:[1],R:[6],M:[1],B:[3,4],J:[10],G:[5,15,2],H:[5],L:[9,8],V:[],D:[13],P:[10,13]};
  const sections=Object.hasOwn(overrides,code)?overrides[code]:(reimbursementMap[code]??[]);
  if(!sections.length){panel.hidden=true;return;}
  panel.innerHTML='<h3>'+escape(code+' '+name)+'｜藥品給付規定</h3>'+
    (sections.length?sections.map((num,i)=>{
      const doc=reimbursementDocs[num];
      return '<a class="rule-link" target="_blank" rel="noopener" href="'+'https://nhi-drug-claims-atc.amy4628hello.chatgpt.site/rules-download/'+num+'">'+escape(doc.name.replace(/\(.*?\)/g,''))+' · '+(doc.url.endsWith('.pdf')?'PDF':'DOCX')+' 下載</a>';
    }).join(''):'<p>藥品對照檔未提供此分類的專屬給付章節，可查閱通則及完整章節目錄。</p>')+
    '<small>下載時即時取得健保署章節頁所列最新版。歷史申報年度請另核對當時規定。</small>'+
    '<a class="rules-source" target="_blank" rel="noopener" href="https://www.nhi.gov.tw/ch/cp-7593-ad2a9-3397-1.html">健保署完整章節目錄</a>';
}
