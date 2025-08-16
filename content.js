(async function(){
  await waitMs(1200);
  const url=location.href;
  const domain=location.hostname;
  const checkoutKeywords=['checkout','cart','payment','order','place-order','bag','buy','confirm','payment'];
  const isCheckout=checkoutKeywords.some(k=>url.toLowerCase().includes(k))||querySelectorsExist(['input[name*="coupon"]','input[id*="coupon"]','input[placeholder*="coupon"]','input[placeholder*="promo"]','input[id*="promo"]']);
  if(!isCheckout) return;
  injectButton();
  chrome.storage.local.get(['autoApply'],async s=>{if(s.autoApply!==false){const coupons=await findCouponsForDomain(domain);if(coupons&&coupons.length){for(const c of coupons){const ok=await tryApplyCoupon(c.code);log(`Tried ${c.code} => ${ok}`);if(ok){notifyUser(`Coupon applied: ${c.code}`);break;}}}}});
  function querySelectorsExist(selectors){for(const s of selectors) if(document.querySelector(s)) return true;return false;}
  function injectButton(){
    if(document.getElementById('superdeals-floating')) return;
    const btn=document.createElement('div');btn.id='superdeals-floating';btn.style.position='fixed';btn.style.right='14px';btn.style.bottom='80px';btn.style.zIndex=999999;btn.style.background='#073642';btn.style.color='white';btn.style.padding='10px 14px';btn.style.borderRadius='8px';btn.style.cursor='pointer';btn.style.fontSize='13px';btn.textContent='SuperDeals: Try Coupons';
    btn.addEventListener('click',async()=>{btn.textContent='Searching...';const coupons=await findCouponsForDomain(domain);if(!coupons||!coupons.length){btn.textContent='No coupons found';setTimeout(()=>btn.textContent='SuperDeals: Try Coupons',2500);return;}openPicker(coupons);btn.textContent='SuperDeals: Try Coupons';});
    document.body.appendChild(btn);
  }
  function openPicker(coupons){const modal=document.createElement('div');modal.style.position='fixed';modal.style.left=0;modal.style.top=0;modal.style.right=0;modal.style.bottom=0;modal.style.background='rgba(0,0,0,0.4)';modal.style.zIndex=9999999;
    const card=document.createElement('div');card.style.width='380px';card.style.margin='80px auto';card.style.background='white';card.style.borderRadius='8px';card.style.padding='12px';
    const title=document.createElement('h3');title.textContent='Coupons Found';title.style.marginTop=0;card.appendChild(title);
    coupons.forEach(c=>{const row=document.createElement('div');row.style.display='flex';row.style.justifyContent='space-between';row.style.alignItems='center';row.style.margin='6px 0';
    const t=document.createElement('div');t.textContent=`${c.code} — ${c.desc||''}`;const tryBtn=document.createElement('button');tryBtn.textContent='Try';
    tryBtn.onclick=async()=>{const tabs=await chrome.tabs.query({active:true,lastFocusedWindow:true});if(!tabs||!tabs[0]) return;chrome.scripting.executeScript({target:{tabId:tabs[0].id},files:['inject/applyForm.js']},()=>{chrome.scripting.executeScript({target:{tabId:tabs[0].id},func:(code)=>window.SuperDealsApply(code),args:[c.code]});});tryBtn.textContent='Tried';};
    row.appendChild(t);row.appendChild(tryBtn);card.appendChild(row);});
    const close=document.createElement('button');close.textContent='Close';close.onclick=()=>modal.remove();card.appendChild(close);modal.appendChild(card);document.body.appendChild(modal);}
  async function findCouponsForDomain(domain){return new Promise(resolve=>{chrome.runtime.sendMessage({type:'FIND_COUPONS',data:{domain,checkoutUrl:location.href}},resp=>{if(!resp||!resp.ok) resolve([]);else resolve(resp.result||[]);});});}
  async function tryApplyCoupon(code){const selectors=['input[name*="coupon"]','input[id*="coupon"]','input[placeholder*="coupon"]','input[placeholder*="promo"]','input[name*="promo"]','input[id*="promo"]'];let input=null;for(const s of selectors){input=document.querySelector(s);if(input) break;}if(!input){const alt=document.querySelector('input[type="text"]');if(alt) input=alt;}if(!input) return false;
    input.focus();input.value=code;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
    const applyBtn=findApplyButtonNear(input)||document.querySelector('button[aria-label*="apply"]')||document.querySelector('button[type="submit"]');if(applyBtn) applyBtn.click();
    await waitMs(1800);const successText=['applied','success','discount','saved','₹','rs','off'];const bodyText=document.body.innerText.toLowerCase();return successText.some(k=>bodyText.includes(k)&&bodyText.includes(code.toLowerCase()));}
  function findApplyButtonNear(input){const p=input.closest('form')||document.body;const btn=p.querySelector('button')||p.querySelector('input[type="submit"]');return btn;}
  function waitMs(ms){return new Promise(r=>setTimeout(r,ms));}
  function log(msg){console.log('[SuperDeals]',msg);}
  function notifyUser(text){try{if(Notification.permission==='granted') new Notification('SuperDeals',{body:text});else console.log('notify:',text);}catch(e){console.log('notify err',e);}}
})();
