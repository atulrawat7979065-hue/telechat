function include_(name){return HtmlService.createHtmlOutputFromFile(name).getContent();}
function doGet(e){
  const q=e&&e.parameter||{};
  if(q.state&&(q.code||q.error)){
    let ok=false;try{ok=callback_(q);}catch(err){/* Do not expose identity, tokens, or request parameters to logs. */}
    return HtmlService.createHtmlOutput('<!doctype html><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#111b35;color:#fff;font:18px system-ui;padding:12vw;line-height:1.6}h1{color:#85e6c9}</style><h1>'+(ok?'Sign-in verified':'Sign-in unavailable')+'</h1><p>'+(ok?'Return to the original TeleChat tab to finish signing in.':'Return to TeleChat and try again. Confirm your account is on the pilot allowlist.')+'</p>').setTitle('TeleChat • Sign-in');
  }
  return HtmlService.createTemplateFromFile('Index').evaluate().setTitle('TeleChat').addMetaTag('viewport','width=device-width, initial-scale=1');
}
function rpc(request){
  const rid=typeof request?.requestId==='string'?request.requestId.slice(0,80):'';
  try{
    require_(request&&request.version==='1'&&typeof request.action==='string'&&request.data&&typeof request.data==='object'&&!Array.isArray(request.data),'INVALID_INPUT','Invalid request.');
    const d=request.data,action=request.action;
    let output;
    if(action==='auth.begin')output=begin_(d);
    else if(action==='auth.complete')output=complete_(d);
    else {
      const actor=actor_(request.sessionToken),u=actor.user;
      switch(action){
        case 'auth.logout': output=lock_(()=>{const s=one_('Sessions',x=>x.id===actor.session.id);s.revoked_at=ISO_();put_('Sessions',s);return true;});break;
        case 'user.me': output=publicUser_(u);break;
        case 'user.update': output=profileUpdate_(u,d);break;
        case 'user.find': output=findUser_(u,d);break;
        case 'chat.list': output=chatList_(u);break;
        case 'chat.createDirect': output={id:createChat_(u,d.userId)};break;
        case 'chat.createSaved': output={id:createChat_(u,u.id)};break;
        case 'message.list': output=history_(u,d);break;
        case 'message.send': output=send_(u,d);break;
        case 'sync.pull': output={chats:chatList_(u),history:d.chatId?history_(u,d):null,serverTime:ISO_()};break;
        case 'media.upload': output=upload_(u,d);break;
        case 'media.download': output=download_(u,d);break;
        default:fail_('NOT_FOUND','This action is not available in the feasibility build.');
      }
    }
    return {ok:true,requestId:rid,data:output};
  }catch(e){
    if(e&&e.telechat)return {ok:false,requestId:rid,error:{code:e.code,message:e.message,retryable:e.retryable}};
    // Generic error only; avoid user content and auth material in logs.
    return {ok:false,requestId:rid,error:{code:'INTERNAL',message:'Something went wrong. Contact the pilot operator if it persists.',retryable:true}};
  }
}
