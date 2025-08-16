document.addEventListener('DOMContentLoaded',async()=>{

  const affiliateInput=document.getElementById('affiliateId');
  const saveAffiliateBtn=document.getElementById('saveAffiliate');
  const appInput=document.getElementById('appUrl');
  const addAppBtn=document.getElementById('addAppUrl');
  const appLinksList=document.getElementById('appLinksList');
  const refreshStatus=document.getElementById('refreshStatus');
  const findCouponsBtn=document.getElementById('findCouponsBtn');
  const couponResults=document.getElementById('couponResults');

  // Load stored affiliate ID
  const s=await chrome.storage.local.get(['affiliateId','appEarningLinks','lastCookieUpdate']);
  if(s.affiliateId) affiliateInput.value=s.affiliateId;
  if(s.appEarningLinks) renderAppLinks(s.appEarningLinks);
  updateRefreshStatus(s.lastCookieUpdate);

  // Save affiliate ID
  saveAffiliateBtn.addEventListener('click',()=>{
    const val=affiliateInput.value.trim();
    chrome.storage.local.set({affiliateId:val});
    alert('Affiliate ID saved!');
  });

  // Add App URL
  addAppBtn.addEventListener('click',()=>{
    const url=appInput.value.trim();
    if(!url) return alert('Enter valid URL');
    chrome.runtime.sendMessage({type:'ADD_APP_LINK',url},resp=>{
      if(resp.ok){renderAppLinks(resp.links);appInput.value='';alert('App link added!');}
    });
  });

  function renderAppLinks(arr){
    appLinksList.innerHTML='';
    arr.forEach(u=>{
      const li=document.createElement('li');li.textContent=u;appLinksList.appendChild(li);
    });
  }

  function updateRefreshStatus(lastTs){
    if(!lastTs){refreshStatus.textContent='Never';return;}
    const diff=Math.floor((Date.now()-lastTs)/1000/60); // in minutes
    if(diff>1440) refreshStatus.textContent=`Last refresh ${Math.floor(diff/60)}h ago (needs refresh)`;
    else refreshStatus.textContent=`Last refresh ${Math.floor(diff/60)}h ago`;
  }

  // Find coupons for current site
  findCouponsBtn.addEventListener('click',async()=>{
    couponResults.innerHTML='Searching...';
    const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true});
    if(!tab) return;
    chrome.runtime.sendMessage({type:'FIND_COUPONS',data:{domain:new URL(tab.url).hostname,checkoutUrl:tab.url}},resp=>{
      couponResults.innerHTML='';
      if(!resp||!resp.ok||!resp.result||!resp.result.length){couponResults.innerHTML='<li>No coupons found</li>';return;}
      resp.result.forEach(c=>{
        const li=document.createElement('li');li.textContent=`${c.code} — ${c.desc||''}`;
        const tryBtn=document.createElement('button');tryBtn.textContent='Try';
        tryBtn.onclick=()=>{chrome.scripting.executeScript({target:{tabId:tab.id},files:['inject/applyForm.js']},()=>{chrome.scripting.executeScript({target:{tabId:tab.id},func:(code)=>window.SuperDealsApply(code),args:[c.code]});});};
        li.appendChild(tryBtn);couponResults.appendChild(li);
      });
    });
  });

});
