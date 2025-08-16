// Fetch coupons from local JSON + remote APIs
async function handleFindCoupons({domain,checkoutUrl,price}){
  try{
    // Local coupons
    const local=await fetch(chrome.runtime.getURL('_local_data/sample_coupons.json')).then(r=>r.json());
    const matched=local.filter(c=>domain.includes(c.domain));

    // Remote APIs
    const stored=await chrome.storage.local.get('couponAPIs');
    const remoteResults=[];
    if(stored.couponAPIs && stored.couponAPIs.length){
      for(const api of stored.couponAPIs){
        try{
          const resp=await fetch(api+'?domain='+encodeURIComponent(domain));
          const j=await resp.json();
          if(j.coupons) remoteResults.push(...j.coupons);
        }catch(e){
          console.warn('Coupon API error:',e);
        }
      }
    }

    // Merge & remove duplicates
    const all=[...matched,...remoteResults];
    const uniq=[]; const seen=new Set();
    for(const c of all){
      if(!seen.has(c.code)){
        uniq.push(c);
        seen.add(c.code);
      }
    }
    return uniq;
  }catch(e){
    console.error('Coupon Engine error:',e);
    return [];
  }
}
