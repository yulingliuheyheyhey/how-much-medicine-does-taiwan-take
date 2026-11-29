const official='https://www.nhi.gov.tw/ch/cp-7593-ad2a9-3397-1.html';
const numerals=['通則','第一節','第二節','第三節','第四節','第五節','第六節','第七節','第八節','第九節','第十節','第十一節','第十二節','第十三節','第十四節','第十五節'];
export default {
 async fetch(request){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/rules-download/')){
   const chapter=Number(path.split('/').pop());
   if(!Number.isInteger(chapter)||chapter<0||chapter>15)return new Response('Invalid chapter',{status:404});
   try{
    const response=await fetch(official,{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw new Error('Source unavailable');
    const html=await response.text();
    const sections=[...html.matchAll(/<span class="fileName">([\s\S]*?)<\/span>\s*<ol class="downloadFiles">([\s\S]*?)<\/ol>/g)];
    const section=sections.find(m=>m[1].startsWith(numerals[chapter]));
    if(!section)throw new Error('Chapter missing');
    const links=[...section[2].matchAll(/href="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'));
    const link=links.find(s=>/\.pdf(?:$|\?)/i.test(s))||links.find(s=>/\.docx?(?:$|\?)/i.test(s))||links[0];
    if(!link)throw new Error('Download missing');
    const target=new URL(link,official);
    if(target.hostname!=='www.nhi.gov.tw')throw new Error('Invalid host');
    return new Response(null,{status:302,headers:{Location:target.href,'Cache-Control':'no-store'}});
   }catch{return new Response(null,{status:302,headers:{Location:official,'Cache-Control':'no-store'}});}
  }
  const asset=assets[path==='/'?'/index.html':path];
  return asset?new Response(asset.body,{headers:{'Content-Type':asset.type}}):new Response('Not found',{status:404});
 }
};
