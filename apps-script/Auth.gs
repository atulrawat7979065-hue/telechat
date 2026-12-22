// Pilot-only OAuth redirect spike. Google tokeninfo is intended for debugging, not production.
function config_(){
  const p=props_().getProperties();
  require_(p.PILOT_ENABLED==='true'&&p.OAUTH_CLIENT_ID&&p.OAUTH_CLIENT_SECRET&&p.OAUTH_REDIRECT_URI&&p.PILOT_EMAILS,'UNAVAILABLE','The restricted pilot has not been configured.');
  require_(/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(p.OAUTH_REDIRECT_URI),'UNAVAILABLE','Configure the exact deployed web app URL.');
  return p;
}
function begin_(d){
  const p=config_();
  require_(token_(d.state)&&token_(d.bindingDigest)&&token_(d.nonce),'INVALID_INPUT','Invalid login attempt.');
  lock_(()=>{
    rate_('anonymous','login',30,60);
    require_(!one_('LoginAttempts',a=>a.state_digest===digest_(d.state)),'CONFLICT','Start a new login.');
    put_('LoginAttempts',{id:ID_(),state_digest:digest_(d.state),binding_digest:d.bindingDigest,nonce_digest:digest_(d.nonce),created_at:ISO_(),expires_at:new Date(Date.now()+600000).toISOString(),status:'OPEN'});
  });
  const params={client_id:p.OAUTH_CLIENT_ID,redirect_uri:p.OAUTH_REDIRECT_URI,response_type:'code',scope:'openid email profile',state:d.state,nonce:d.nonce,access_type:'online',prompt:'select_account'};
  return {url:'https://accounts.google.com/o/oauth2/v2/auth?'+Object.keys(params).map(k=>encodeURIComponent(k)+'='+encodeURIComponent(params[k])).join('&')};
}
function responseJson_(url,options){
  const res=UrlFetchApp.fetch(url,Object.assign({muteHttpExceptions:true,followRedirects:false},options));
  require_(res.getResponseCode()===200,'UNAUTHENTICATED','Google sign-in could not be verified.');
  try{return JSON.parse(res.getContentText());}catch(e){fail_('UNAUTHENTICATED','Invalid identity response.');}
}
function callback_(q){
  const p=config_();
  require_(token_(q.state),'UNAUTHENTICATED','Invalid sign-in state.');
  const attempt=lock_(()=>{
    const a=one_('LoginAttempts',x=>x.state_digest===digest_(q.state));
    require_(a&&a.status==='OPEN'&&Date.parse(a.expires_at)>Date.now(),'UNAUTHENTICATED','Login attempt expired or already used.');
    a.status='VERIFYING';put_('LoginAttempts',a);return a;
  });
  try{
    require_(typeof q.code==='string'&&q.code.length<4096&&!q.error,'UNAUTHENTICATED','Sign-in was cancelled or rejected.');
    const tokens=responseJson_('https://oauth2.googleapis.com/token',{method:'post',payload:{code:q.code,client_id:p.OAUTH_CLIENT_ID,client_secret:p.OAUTH_CLIENT_SECRET,redirect_uri:p.OAUTH_REDIRECT_URI,grant_type:'authorization_code'}});
    require_(typeof tokens.id_token==='string'&&tokens.id_token.length<16384,'UNAUTHENTICATED','Missing Google ID token.');
    const check=responseJson_('https://oauth2.googleapis.com/tokeninfo',{method:'post',payload:{id_token:tokens.id_token}});
    const parts=tokens.id_token.split('.');
    require_(parts.length===3,'UNAUTHENTICATED','Invalid ID token.');
    const claims=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[1]+'='.repeat((4-parts[1].length%4)%4))).getDataAsString('UTF-8'));
    require_(['https://accounts.google.com','accounts.google.com'].includes(check.iss)&&check.aud===p.OAUTH_CLIENT_ID&&claims.aud===p.OAUTH_CLIENT_ID&&Number(check.exp)*1000>Date.now()&&Number(claims.exp)*1000>Date.now()&&check.sub===claims.sub&&typeof claims.sub==='string'&&claims.sub.length>0&&typeof claims.nonce==='string'&&digest_(claims.nonce)===attempt.nonce_digest,'UNAUTHENTICATED','Identity verification failed.');
    require_((check.email_verified==='true'||check.email_verified===true)&&typeof check.email==='string'&&check.email===claims.email,'UNAUTHENTICATED','A verified Google email is required.');
    const email=check.email.toLowerCase();
    const allowed=p.PILOT_EMAILS.split(',').map(x=>x.trim().toLowerCase());
    require_(allowed.includes(email)&&(/@gmail\.com$/.test(email)||!!check.hd),'FORBIDDEN','This account is not authorized for the pilot.');
    lock_(()=>{const a=one_('LoginAttempts',x=>x.id===attempt.id);require_(a&&a.status==='VERIFYING'&&Date.parse(a.expires_at)>Date.now(),'UNAUTHENTICATED','Login expired.');Object.assign(a,{status:'VERIFIED',google_sub:claims.sub,email,display_name:String(claims.name||email.split('@')[0]).slice(0,64)});put_('LoginAttempts',a);});
    return true;
  }catch(e){lock_(()=>{const a=one_('LoginAttempts',x=>x.id===attempt.id);if(a&&a.status==='VERIFYING'){a.status='FAILED';put_('LoginAttempts',a);}});throw e;}
}
function complete_(d){
  config_();
  require_(token_(d.state)&&token_(d.binding)&&token_(d.sessionToken),'INVALID_INPUT','Invalid login data.');
  return lock_(()=>{
    const a=one_('LoginAttempts',x=>x.state_digest===digest_(d.state));
    require_(a&&a.binding_digest===digest_(d.binding)&&Date.parse(a.expires_at)>Date.now(),'UNAUTHENTICATED','Login attempt is invalid or expired.');
    if(a.status==='OPEN'||a.status==='VERIFYING')return {pending:true};
    require_(a.status==='VERIFIED','UNAUTHENTICATED','Sign-in was not completed. Please start again.');
    let u=one_('Users',x=>x.google_sub===a.google_sub);
    if(!u){
      require_(!one_('Users',x=>x.email===a.email),'FORBIDDEN','Account identity changed. Contact the operator.');
      u=put_('Users',{id:ID_(),google_sub:a.google_sub,email:a.email,username:'',username_norm:'',display_name:a.display_name,created_at:ISO_(),status:'ACTIVE'});
    }
    require_(u.status==='ACTIVE','FORBIDDEN','Your account is not active.');
    require_(!one_('Sessions',x=>x.token_digest===digest_(d.sessionToken)),'CONFLICT','Start a new sign-in.');
    a.status='CONSUMED';put_('LoginAttempts',a);
    put_('Sessions',{id:ID_(),user_id:u.id,token_digest:digest_(d.sessionToken),created_at:ISO_(),expires_at:new Date(Date.now()+8*3600000).toISOString(),revoked_at:''});
    return {user:publicUser_(u)};
  });
}
function publicUser_(u){return {id:u.id,username:u.username,displayName:u.display_name};}
function actor_(token){
  const c=config_();require_(token_(token),'UNAUTHENTICATED','Sign in to continue.');
  const s=one_('Sessions',r=>r.token_digest===digest_(token));
  require_(s&&!s.revoked_at&&Date.parse(s.expires_at)>Date.now(),'UNAUTHENTICATED','Session expired. Sign in again.');
  const u=one_('Users',r=>r.id===s.user_id);
  require_(u&&u.status==='ACTIVE'&&c.PILOT_EMAILS.split(',').map(x=>x.trim().toLowerCase()).includes(u.email),'FORBIDDEN','Account access revoked.');
  return {user:u,session:s};
}
