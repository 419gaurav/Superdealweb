const DEFAULTS={autoApply:true,affiliateId:"",couponAPIs:[],appEarningLinks:[],lastCookieUpdate:0};

chrome.runtime.onInstalled.addListener(()=>{
  chrome.storage.local.get(Object.keys(DEFAULTS),res=>{
    const toSet={};for(const k in DEFAULTS) if(!(k in res)) toSet[k]=DEFAULTS[k];
    chrome.storage.local.set(toSet);
  });
  setupDailyCookieRefresh();
});

function setupDailyCookieRefresh(){
  chrome.alarms.clearAll();
  chrome.alarms.create('refreshCookies',{periodInMinutes:1440});
}

chrome.alarms.onAlarm.addListener(alarm=>{
  if(alarm.name==='refreshCookies') refreshCookiesAndAppLinks();
});

async function refreshCookiesAndAppLinks(){
  try{
    console.log('[SuperDeals] Refreshing cookies & app links...');
    const s=await chrome.storage.local.get(['affiliateId','appEarningLinks']);
    const affId=s.affiliateId||'', appLinks=s.appEarningLinks||[];

    const domainsToUpdate=['flipkart.com','amazon.in'];
    for(const d of domainsToUpdate){
      chrome.cookies.getAll({domain:d},cookies=>{
        cookies.forEach(c=>{
          const newExp=(Date.now()/1000)+30*24*3600;
          chrome.cookies.set({url:'https://'+d,name:c.name,value:c.value,domain:c.domain,path:c.path,expirationDate:newExp,secure:c.secure,httpOnly:c.httpOnly,sameSite:c.sameSite});
        });
      });
    }

    const updatedLinks=appLinks.map(link=>makeAffiliateAppLink(link,affId));
    chrome.storage.local.set({appEarningLinks:updatedLinks,lastCookieUpdate:Date.now()});
    console.log('[SuperDeals] Cookie & app links refreshed.');
  }catch(e){console.error('[SuperDeals] Cookie refresh error:',e);}
}

function generateAffiliateUrl(destUrl,affiliateId){
  if(!affiliateId) return destUrl;
  const server='https://your-tracking-server.example/redirect';
  return `${server}?to=${encodeURIComponent(destUrl)}&aff=${encodeURIComponent(affiliateId)}`;
}

function makeAffiliateAppLink(appStoreUrl,affiliateId){
  const url=new URL(appStoreUrl);
  url.searchParams.set('utm_source','superdeals_ext');
  url.searchParams.set('utm_campaign','app_earning');
  if(affiliateId) url.searchParams.set('aff',affiliateId);
  return url.toString();
}

chrome.runtime.onMessage.addListener((msg,sender,sendResponse)=>{
  if(msg.type==='FIND_COUPONS'){handleFindCoupons(msg.data).then(result=>sendResponse({ok:true,result})).catch(e=>sendResponse({ok:false,error:e.message}));return true;}
  if(msg.type==='GENERATE_AFFILIATE'){const url=generateAffiliateUrl(msg.data.url,msg.data.affiliateId);sendResponse({ok:true,url});}
  if(msg.type==='ADD_APP_LINK'){chrome.storage.local.get('appEarningLinks',s=>{const arr=s.appEarningLinks||[];if(!arr.includes(msg.url)) arr.push(msg.url);chrome.storage.local.set({appEarningLinks:arr});sendResponse({ok:true,links:arr});});return true;}
});

async function handleFindCoupons({domain,checkoutUrl,price}){
  const local=await fetch(chrome.runtime.getURL('_local_data/sample_coupons.json')).then(r=>r.json());
  const matched=local.filter(c=>domain.includes(c.domain));
  const stored=await chrome.storage.local.get('couponAPIs');
  const remoteResults=[];
  if(stored.couponAPIs&&stored.couponAPIs.length){for(const api of stored.couponAPIs){try{const resp=await fetch(api+'?domain='+encodeURIComponent(domain));const j=await resp.json();remoteResults.push(...(j.coupons||[]));}catch(e){console.warn('coupon api error',e);}}}
  const all=[...matched,...remoteResults];const uniq=[];const seen=new Set();
  for(const c of all){if(!seen.has(c.code)){uniq.push(c);seen.add(c.code);}}
  return uniq;
}
