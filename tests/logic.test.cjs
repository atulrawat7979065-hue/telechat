'use strict';
// Local deterministic harness: real handler logic, fake storage/provider. Not Google integration evidence.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const dir=path.join(__dirname,'../apps-script');
function runtime(){
  const tables=Object.create(null),files=new Map(),properties={
    PILOT_ENABLED:'true',OAUTH_CLIENT_ID:'test.apps.googleusercontent.com',OAUTH_CLIENT_SECRET:'test-only',
    OAUTH_REDIRECT_URI:'https://script.google.com/macros/s/mock/exec',PILOT_EMAILS:'alice@gmail.com,bob@gmail.com,charlie@gmail.com',TEMP_FOLDER_ID:'temp'
  };
  const ctx=vm.createContext({console,Buffer,Utilities:{getUuid:crypto.randomUUID,DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(_,v)=>[...crypto.createHash('sha256').update(typeof v==='string'?v:Buffer.from(v)).digest()],base64Decode:s=>[...Buffer.from(s,'base64')],base64Encode:b=>Buffer.from(b).toString('base64'),base64DecodeWebSafe:s=>[...Buffer.from(s,'base64url')],newBlob:(bytes,mime,name)=>({getBytes:()=>bytes,getDataAsString:()=>Buffer.from(bytes).toString(),mime,name})},PropertiesService:{getScriptProperties:()=>({getProperties:()=>({...properties}),getProperty:k=>properties[k]})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},DriveApp:{getFolderById:()=>({createFile:blob=>{const id=crypto.randomUUID();const f={getId:()=>id,getBlob:()=>blob,setTrashed:()=>files.delete(id)};files.set(id,f);return f;}}),getFileById:id=>files.get(id)}});
  for(const f of ['Repository.gs','Setup.gs','Auth.gs','Chat.gs','Media.gs','Code.gs'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx,{filename:f});
  ctx.all_=(name)=>(tables[name]||[]).map(x=>({...x}));
  ctx.put_=(name,obj)=>{const rows=tables[name]??=[];const row=obj._row||rows.length+2;const out={...obj,_row:row};rows[row-2]=out;return {...out};};
  const secret=()=>crypto.randomBytes(32).toString('hex');
  const users=['alice','bob','charlie'].map((name,i)=>({id:crypto.randomUUID(),username:name,username_norm:name,display_name:name,email:name+'@gmail.com',status:'ACTIVE',google_sub:'sub'+i}));
  const tokens=users.map(u=>{ctx.put_('Users',u);const tok=secret();ctx.put_('Sessions',{id:crypto.randomUUID(),user_id:u.id,token_digest:ctx.digest_(tok),expires_at:new Date(Date.now()+10000000).toISOString()});return tok;});
  const call=(i,action,data={})=>ctx.rpc({version:'1',requestId:'test',sessionToken:tokens[i],action,data});
  const ok=(i,action,data={})=>{const r=call(i,action,data);assert.equal(r.ok,true,JSON.stringify(r));return r.data;};
  const denied=(i,action,data={},code='FORBIDDEN')=>{const r=call(i,action,data);assert.equal(r.ok,false);assert.equal(r.error.code,code);};
  const direct=()=>ok(0,'chat.createDirect',{userId:users[1].id}).id;
  return {ctx,tables,files,properties,users,tokens,call,ok,denied,direct,secret};
}
test('missing and expired sessions fail closed; actor is not taken from payload',()=>{
  const x=runtime();x.denied(99,'user.me',{},'UNAUTHENTICATED');
  const u=x.ok(0,'user.me',{userId:x.users[1].id});assert.equal(u.id,x.users[0].id);assert.equal('email' in u,false);
  x.tables.Sessions[0].expires_at='2000-01-01T00:00:00Z';x.denied(0,'user.me',{},'UNAUTHENTICATED');
});
test('profile validation and case-insensitive unique usernames',()=>{
  const x=runtime();x.denied(0,'user.update',{displayName:'Alice',username:'BOB'},'CONFLICT');
  x.denied(0,'user.update',{displayName:'Alice',username:'<script>'},'INVALID_INPUT');
  x.ok(0,'user.update',{displayName:'Alice',username:'new_alice'});assert.equal(x.ok(1,'user.find',{username:'NEW_ALICE'}).id,x.users[0].id);
});
test('direct pair is canonical; nonmember cannot open chat; saved chat is private',()=>{
  const x=runtime(),id=x.direct();assert.equal(x.ok(1,'chat.createDirect',{userId:x.users[0].id}).id,id);
  x.denied(2,'message.list',{chatId:id});assert.equal(x.ok(2,'chat.list').length,0);
  const saved=x.ok(0,'chat.createSaved').id;x.denied(1,'message.list',{chatId:saved});
});
test('retry idempotency, changed payload rejection, ordering and actor anti-spoof',()=>{
  const x=runtime(),chatId=x.direct(),clientMessageId=crypto.randomUUID(),text='=1+1 <script>alert(1)</script>';
  const d={chatId,clientMessageId,text,senderId:x.users[2].id};
  const a=x.ok(0,'message.send',d),b=x.ok(0,'message.send',d);
  assert.equal(a.id,b.id);assert.equal(a.senderId,x.users[0].id);assert.equal(a.text,text);assert.equal(x.tables.Messages.length,1);
  x.denied(0,'message.send',{...d,text:'other'},'CONFLICT');x.denied(2,'message.send',{...d,clientMessageId:crypto.randomUUID()});
  const c=x.ok(1,'message.send',{chatId,clientMessageId:crypto.randomUUID(),text:'reply'});assert.equal(c.seq,2);
  assert.equal(x.ok(0,'sync.pull',{chatId}).history.messages.length,2);
});
test('private media access is membership and attachment-state checked',()=>{
  const x=runtime(),chatId=x.direct(),bytes=Buffer.from('hello world');
  const a=x.ok(0,'media.upload',{chatId,name:'notes.txt',mime:'text/plain',base64:bytes.toString('base64')});
  x.denied(1,'media.download',{attachmentId:a.id});x.denied(2,'media.download',{attachmentId:a.id});
  x.ok(0,'message.send',{chatId,clientMessageId:crypto.randomUUID(),text:'notes',attachmentId:a.id});
  const f=x.ok(1,'media.download',{attachmentId:a.id});assert.equal(Buffer.from(f.base64,'base64').toString(),'hello world');assert.equal('drive_file_id' in f,false);
  x.denied(2,'media.download',{attachmentId:a.id});
  x.denied(1,'message.send',{chatId,clientMessageId:crypto.randomUUID(),attachmentId:a.id});
});
test('MIME/extension mismatch and invalid magic signature are refused',()=>{
  const x=runtime(),chatId=x.direct(),base64=Buffer.from('not a png').toString('base64');
  x.denied(0,'media.upload',{chatId,name:'a.png',mime:'image/png',base64},'INVALID_INPUT');
  x.denied(0,'media.upload',{chatId,name:'a.html',mime:'text/html',base64},'INVALID_INPUT');
  x.denied(2,'media.upload',{chatId,name:'a.txt',mime:'text/plain',base64});
});
test('login state is browser-bound and consumed exactly once',()=>{
  const x=runtime(),state=x.secret(),binding=x.secret(),sessionToken=x.secret(),nonce=x.secret();
  const b=x.ok(99,'auth.begin',{state,bindingDigest:x.ctx.digest_(binding),nonce});assert.ok(b.url.includes('accounts.google.com'));
  assert.equal(x.ok(99,'auth.complete',{state,binding,sessionToken}).pending,true);
  x.denied(99,'auth.complete',{state,binding:x.secret(),sessionToken},'UNAUTHENTICATED');
  // Simulate verified callback output, never a production shortcut; test callback itself separately.
  const a=x.tables.LoginAttempts[0];Object.assign(a,{status:'VERIFIED',google_sub:x.users[0].google_sub,email:x.users[0].email,display_name:'Alice'});
  assert.equal(x.ok(99,'auth.complete',{state,binding,sessionToken}).user.id,x.users[0].id);
  x.denied(99,'auth.complete',{state,binding,sessionToken:x.secret()},'UNAUTHENTICATED');
  assert.equal(x.tables.Sessions.some(s=>s.token_digest===sessionToken),false);
});
test('OIDC callback checks nonce, verified allowlisted email, audience and replay',()=>{
  const x=runtime(),state=x.secret(),binding=x.secret(),nonce=x.secret();
  x.ok(99,'auth.begin',{state,bindingDigest:x.ctx.digest_(binding),nonce});
  const claims={iss:'https://accounts.google.com',aud:x.properties.OAUTH_CLIENT_ID,exp:Math.floor(Date.now()/1000)+300,sub:x.users[0].google_sub,email:x.users[0].email,email_verified:true,nonce,name:'Alice'};
  const jwt='header.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.sig';
  x.ctx.responseJson_=(url)=>url.endsWith('/token')?{id_token:jwt}:claims;
  assert.equal(x.ctx.callback_({state,code:'test'}),true);
  assert.throws(()=>x.ctx.callback_({state,code:'test'}));
  const state2=x.secret();x.ok(99,'auth.begin',{state:state2,bindingDigest:x.ctx.digest_(binding),nonce:x.secret()});
  assert.throws(()=>x.ctx.callback_({state:state2,code:'test'}));assert.equal(x.tables.LoginAttempts[1].status,'FAILED');
});
test('5 MiB exact size boundary and oversize rejection in validation',()=>{
  const x=runtime(),bytes=new Uint8Array(5*1024*1024).fill(65);x.ctx.validFile_('text/plain','test.txt',bytes);
  assert.throws(()=>x.ctx.validFile_('text/plain','test.txt',new Uint8Array(5*1024*1024+1).fill(65)));
});
test('logout revokes session; disabled pilot refuses authentication',()=>{
  const x=runtime();x.ok(0,'auth.logout');x.denied(0,'user.me',{},'UNAUTHENTICATED');
  x.properties.PILOT_ENABLED='false';x.denied(1,'user.me',{},'UNAVAILABLE');
});
