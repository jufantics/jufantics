(function(){
  const ACCOUNT_KEY='jufantics_family_test_v1';
  function account(){try{return JSON.parse(localStorage.getItem(ACCOUNT_KEY)||'null')}catch{return null}}
  function expiresAt(value){
    if(!value?.created)return null;
    const date=new Date(value.created);if(Number.isNaN(date.getTime()))return null;
    value.plan?.startsWith('monthly')?date.setMonth(date.getMonth()+1):date.setFullYear(date.getFullYear()+1);
    return date;
  }
  function hasActiveAccount(){
    const value=account();
    // Solo se usa cuando la persona eligió explícitamente la prueba local.
    if(sessionStorage.getItem('jufantics_force_local')==='1'&&value?.status==='active-test'){
      const expiry=expiresAt(value);if(!expiry||expiry.getTime()>Date.now())return true;
    }
    if(window.JufanticsRemoteAuth?.configured)return Boolean(window.JufanticsRemoteAuth.snapshot()?.hasAccess);
    return false;
  }
  const tier=story=>story?.access||(story?.free?'free':'premium');
  const canOpen=story=>tier(story)==='free'||hasActiveAccount();
  const waitLimit=(promise,milliseconds=6500)=>Promise.race([
    promise,
    new Promise((_,reject)=>setTimeout(()=>reject(new Error('El servicio de acceso tarda demasiado en responder.')),milliseconds))
  ]);
  const prepare=async story=>{
    if(tier(story)==='free')return true;
    if(!window.JufanticsRemoteAuth?.configured||sessionStorage.getItem('jufantics_force_local')==='1')return hasActiveAccount();
    try{await waitLimit(window.JufanticsRemoteAuth.ready())}
    catch(error){document.dispatchEvent(new CustomEvent('jufantics:remote-auth-error',{detail:error}))}
    return hasActiveAccount();
  };
  function requireStory(story){
    if(canOpen(story))return true;
    alert('Este cuento y sus actividades requieren una cuenta familiar activa.');
    location.replace('index.html#biblioteca');return false;
  }
  window.JufanticsAccess={account,hasActiveAccount,tier,canOpen,requireStory,prepare};
})();
