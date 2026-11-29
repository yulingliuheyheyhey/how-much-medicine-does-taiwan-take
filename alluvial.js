const flowColors=['#89b8d6','#ffad9e'];
const flowLabels=['男性','女性'];
const flowAtc=document.getElementById('flow-atc');
const flowVendor=document.getElementById('flow-vendor');
const flowAtcNames=new Map(alluvialRows.map(r=>[r[0],r[0]+' '+r[1]]));
const flowVendorNames=new Map(alluvialRows.map(r=>[r[2],r[2]||'未填藥商']));
function fillFlowOptions(select, names){
  select.append(new Option('全部','all'));
  for(const [key,name] of [...names].sort((a,b)=>a[1].localeCompare(b[1],'zh-TW'))){
    select.append(new Option(name,'item:'+key));
  }
  select.addEventListener('change',renderAlluvial);
}
fillFlowOptions(flowAtc,flowAtcNames);
fillFlowOptions(flowVendor,flowVendorNames);

function renderAlluvial(){
  const rows=alluvialRows.filter(r=>(flowAtc.value==='all'||flowAtc.value==='item:'+r[0])
    &&(flowVendor.value==='all'||flowVendor.value==='item:'+r[2]));
  const rank=column=>{
    const map=new Map();
    for(const r of rows)map.set(r[column],(map.get(r[column])??0)+r[3]+r[4]);
    return [...map].sort((a,b)=>b[1]-a[1]);
  };
  const left=rank(0),right=rank(2);
  const total=left.reduce((sum,item)=>sum+item[1],0);
  const svg=document.getElementById('flow-chart');
  document.getElementById('flow-total').textContent='四年合計申報量（目前範圍） '+fmt.format(total/10);
  if(!total){svg.innerHTML='<text x="530" y="90" text-anchor="middle">此組合沒有申報量</text>';return;}
  const other=Symbol('other');
  const topLeft=new Set(left.slice(0,12).map(([key])=>key));
  const topRight=new Set(right.slice(0,16).map(([key])=>key));
  const aggregated=new Map();
  for(const [code,,vendor,male,female] of rows){
    const from=topLeft.has(code)?code:other;
    const to=topRight.has(vendor)?vendor:other;
    const destinations=aggregated.get(from)??new Map();
    const amounts=destinations.get(to)??[0,0];
    amounts[0]+=male;amounts[1]+=female;
    destinations.set(to,amounts);aggregated.set(from,destinations);
  }
  const links=[];
  for(const [from,destinations] of aggregated){
    for(const [to,amounts] of destinations)amounts.forEach((amount,sex)=>{
      if(amount)links.push({keys:[from,sex,to],amount,sex});
    });
  }
  const columns=[ [...topLeft], [0,1], [...topRight] ];
  if(left.length>12)columns[0].push(other);
  if(right.length>16)columns[2].push(other);
  const x=[224,526,806],nodeWidth=12,gap=9,start=47;
  const scale=(645-gap*(Math.max(...columns.map(c=>c.length))-1))/total;
  const name=(column,key)=>column===1?flowLabels[key]:
    key===other?(column===0?'其他 ATC 分類':'其他藥商'):(column===0?flowAtcNames:flowVendorNames).get(key);
  const nodes=columns.map((keys,column)=>{
    let y=start;
    return keys.map(key=>{
      const matching=links.filter(link=>link.keys[column]===key).sort((a,b)=>a.sex-b.sex);
      const amount=matching.reduce((sum,link)=>sum+link.amount,0);
      const node={key,y,amount};
      for(const link of matching){link[column]=y;y+=link.amount*scale;}
      y+=gap;
      return node;
    });
  });
  const ribbon=(x1,y1,x2,y2,h)=>{
    const mid=(x1+x2)/2;
    return `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2} L${x2},${y2+h} C${mid},${y2+h} ${mid},${y1+h} ${x1},${y1+h} Z`;
  };
  const paths=links.map(link=>{
    const h=link.amount*scale;
    const label=link.keys.map((key,column)=>name(column,key)).join(' → ')+'：'+fmt.format(link.amount/10);
    const path=ribbon(x[0]+nodeWidth,link[0],x[1],link[1],h)+' '+ribbon(x[1]+nodeWidth,link[1],x[2],link[2],h);
    return `<path d="${path}" fill="${flowColors[link.sex]}" data-tip="${escape(label)}"><title>${escape(label)}</title></path>`;
  }).join('');
  const labels=nodes.map((list,column)=>list.map(node=>{
    const label=name(column,node.key);
    const text=label.length>15?label.slice(0,15)+'…':label;
    const tx=column===0?x[column]-7:x[column]+nodeWidth+7;
    const h=node.amount*scale;
    return `<g data-tip="${escape(label+'：'+fmt.format(node.amount/10))}"><rect x="${x[column]}" y="${node.y}" width="${nodeWidth}" height="${h}" fill="${column===1?flowColors[node.key]:'#34424a'}"/>${h>=10?`<text x="${tx}" y="${node.y+h/2+4}" text-anchor="${column===0?'end':'start'}">${escape(text)}</text>`:''}</g>`;
  }).join('')).join('');
  svg.innerHTML=['ATC 3 碼','性別','藥商'].map((label,i)=>`<text class="flow-heading" x="${x[i]+6}" y="24" text-anchor="middle">${label}</text>`).join('')+paths+labels;
}
