// Affiliate URL generator
function generateAffiliateUrl(destUrl,affiliateId){
  if(!affiliateId) return destUrl;
  const server='https://your-tracking-server.example/redirect';
  return `${server}?to=${encodeURIComponent(destUrl)}&aff=${encodeURIComponent(affiliateId)}`;
}

// App store URL with affiliate tracking
function makeAffiliateAppLink(appStoreUrl,affiliateId){
  try{
    const url=new URL(appStoreUrl);
    url.searchParams.set('utm_source','superdeals_ext');
    url.searchParams.set('utm_campaign','app_earning');
    if(affiliateId) url.searchParams.set('aff',affiliateId);
    return url.toString();
  }catch(e){
    console.error('Invalid App URL:',appStoreUrl);
    return appStoreUrl;
  }
}
