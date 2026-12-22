// Direct and saved chats are the Phase 0 isolation harness. No group/channel actions in this build.
function participants_(chat){return chat.pair_key.split(':');}
function member_(u,chatId){
  const c=one_('Chats',x=>x.id===id_(chatId));
  require_(c&&participants_(c).includes(u.id),'FORBIDDEN','Conversation unavailable.');
  return c;
}
function profileUpdate_(u,d){
  const name=text_(d.displayName,64,'Display name').trim(),username=username_(d.username);
  return lock_(()=>{
    require_(!one_('Users',x=>x.id!==u.id&&x.username_norm===username.toLowerCase()),'CONFLICT','That username is taken.');
    const row=one_('Users',x=>x.id===u.id);Object.assign(row,{username,username_norm:username.toLowerCase(),display_name:name});put_('Users',row);return publicUser_(row);
  });
}
function findUser_(u,d){
  require_(u.username,'FORBIDDEN','Complete your profile first.');
  lock_(()=>rate_(u.id,'lookup',15,60));
  const target=one_('Users',x=>x.username_norm===username_(d.username).toLowerCase()&&x.status==='ACTIVE');
  return target?publicUser_(target):null;
}
function createChat_(u,target){
  require_(u.username,'FORBIDDEN','Complete your profile first.');id_(target);
  return lock_(()=>{
    const other=one_('Users',x=>x.id===target&&x.status==='ACTIVE'&&x.username);
    require_(other,'NOT_FOUND','User unavailable.');
    const key=[...new Set([u.id,target])].sort().join(':');
    const prior=one_('Chats',x=>x.pair_key===key);
    return (prior||put_('Chats',{id:ID_(),type:target===u.id?'saved':'direct',pair_key:key,created_at:ISO_()})).id;
  });
}
function messagesFor_(chat){return all_('Messages').filter(x=>x.chat_id===chat.id).sort((a,b)=>Number(a.seq)-Number(b.seq));}
function chatList_(u){
  const users=all_('Users'),messages=all_('Messages'),chats=all_('Chats').filter(c=>participants_(c).includes(u.id));
  return chats.map(c=>{
    const other=users.find(x=>x.id===participants_(c).find(id=>id!==u.id));
    const last=messages.filter(m=>m.chat_id===c.id).sort((a,b)=>Number(b.seq)-Number(a.seq))[0];
    return {id:c.id,type:c.type,title:c.type==='saved'?'Saved messages':other?other.display_name:'Unavailable user',username:other?.username||'',lastText:last?(last.body_text||'Attachment'):'No messages yet',lastAt:last?.created_at||c.created_at};
  }).sort((a,b)=>b.lastAt.localeCompare(a.lastAt));
}
function viewMessage_(row,attachments){
  const a=row.attachment_id&&attachments.find(x=>x.id===row.attachment_id&&x.status==='STORED');
  return {id:row.id,seq:Number(row.seq),senderId:row.sender_id,text:row.body_text,createdAt:row.created_at,attachment:a?{id:a.id,name:a.display_name,mime:a.mime_type,bytes:Number(a.bytes)}:null};
}
function history_(u,d){
  const chat=member_(u,d.chatId),rows=messagesFor_(chat),before=d.before===undefined?Infinity:number_(d.before,1,1000000);
  const valid=rows.filter(x=>Number(x.seq)<before),page=valid.slice(-50),attachments=page.some(m=>m.attachment_id)?all_('Attachments'):[];
  return {messages:page.map(x=>viewMessage_(x,attachments)),hasOlder:valid.length>page.length};
}
function send_(u,d){
  require_(u.username,'FORBIDDEN','Complete your profile first.');
  const chatId=id_(d.chatId),clientId=id_(d.clientMessageId),body=text_(d.text,4000,'Message',true);
  const aid=d.attachmentId?id_(d.attachmentId):'';
  require_(body.trim()||aid,'INVALID_INPUT','Write a message or attach a file.');
  const fingerprint=digest_(JSON.stringify([chatId,body,aid]));
  return lock_(()=>{
    const chat=member_(u,chatId),all=all_('Messages'),prior=all.find(x=>x.sender_id===u.id&&x.client_message_id===clientId);
    if(prior){require_(prior.payload_digest===fingerprint,'CONFLICT','This send ID was already used.');return viewMessage_(prior,all_('Attachments'));}
    rate_(u.id,'send',30,60);
    let attachment;
    if(aid){
      attachment=one_('Attachments',x=>x.id===aid);
      require_(attachment&&attachment.chat_id===chat.id&&attachment.owner_id===u.id&&attachment.status==='STORED'&&!all.some(x=>x.attachment_id===aid),'FORBIDDEN','Attachment unavailable.');
    }
    const seq=all.filter(x=>x.chat_id===chat.id).reduce((max,x)=>Math.max(max,Number(x.seq)),0)+1;
    // Single durable row is the commit. A retry checks the same caller/client ID and payload.
    const m=put_('Messages',{id:ID_(),chat_id:chat.id,seq,sender_id:u.id,client_message_id:clientId,kind:aid?'FILE':'TEXT',body_text:body,attachment_id:aid,payload_digest:fingerprint,created_at:ISO_()});
    return viewMessage_(m,attachment?[attachment]:[]);
  });
}
