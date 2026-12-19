(()=>{
  const key='nhi-drug-claims-hide-intro';
  const intro=document.getElementById('intro');
  const main=document.getElementById('dashboard-main');
  const checkbox=document.getElementById('intro-skip-next');
  let hidden=false;
  try{hidden=localStorage.getItem(key)==='true';}catch{}
  if(hidden)return;
  intro.hidden=false;
  main.hidden=true;
  function remember(){
    try{
      if(checkbox.checked)localStorage.setItem(key,'true');
      else localStorage.removeItem(key);
    }catch{}
  }
  checkbox.addEventListener('change',remember);
  function enter(){
    remember();
    intro.hidden=true;
    main.hidden=false;
    window.scrollTo(0,0);
    window.dispatchEvent(new Event('resize'));
    document.getElementById('year').focus({preventScroll:true});
  }
  document.getElementById('intro-skip').addEventListener('click',enter);
  document.getElementById('intro-enter').addEventListener('click',enter);
  function reveal(buttonId,targetId){
    const button=document.getElementById(buttonId);
    button.addEventListener('click',()=>{
      const target=document.getElementById(targetId);
      button.hidden=true;
      button.setAttribute('aria-expanded','true');
      target.hidden=false;
      target.scrollIntoView({behavior:'smooth',block:'nearest'});
    });
  }
  document.getElementById('intro-exact-total').textContent=
    new Intl.NumberFormat('zh-TW',{maximumFractionDigits:1}).format(years['114'].reduce((sum,row)=>sum+row[6],0));
  reveal('intro-reveal-total','intro-total');
  reveal('intro-reveal-person','intro-person');
  reveal('intro-reveal-daily','intro-daily');
})();
