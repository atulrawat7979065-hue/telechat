// P0 feasibility storage. RAW string writes; public IDs are independent of sheet rows.
const SCHEMA_ = {
  Users: ['id','google_sub','email','username','username_norm','display_name','created_at','status'],
  Sessions: ['id','user_id','token_digest','created_at','expires_at','revoked_at'],
  LoginAttempts: ['id','state_digest','binding_digest','nonce_digest','created_at','expires_at','status','google_sub','email','display_name'],
  Chats: ['id','type','pair_key','created_at'],
  ChatMembers: ['chat_id','user_id','last_delivered_seq','last_read_seq','created_at'],
  Messages: ['id','chat_id','seq','sender_id','client_message_id','kind','body_text','attachment_id','payload_digest','created_at'],
  Attachments: ['id','owner_id','chat_id','drive_file_id','display_name','mime_type','bytes','sha256','created_at','status'],
  RateLimits: ['actor_hash','bucket','window_start','count'],
  SchemaVersion: ['version','applied_at']
};
const CAPS_ = { Users:100, Sessions:2000, LoginAttempts:2000, Chats:1000, ChatMembers:2000, Messages:10000, Attachments:1000, RateLimits:5000, SchemaVersion:10 };
const LIMIT_ = 5*1024*1024;
const ISO_ = () => new Date().toISOString();
const ID_ = () => Utilities.getUuid();
function props_(){return PropertiesService.getScriptProperties();}
function fail_(code,message,retryable){throw {telechat:true,code,message,retryable:!!retryable};}
function require_(condition,code,message){if(!condition)fail_(code,message);}
function lock_(fn){const lock=LockService.getScriptLock();if(!lock.tryLock(5000))fail_('BUSY','The app is busy. Try again.',true);try{return fn();}finally{lock.releaseLock();}}
function digest_(value){return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(value),Utilities.Charset.UTF_8));}
function hex_(bytes){return bytes.map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');}
function token_(value){return typeof value==='string' && /^[a-f0-9]{64}$/.test(value);}
function dbId_(tab){const id=props_().getProperty(tab==='Messages'?'MESSAGE_DB_ID':'CORE_DB_ID');require_(id,'UNAVAILABLE','The operator has not initialized the app.');return id;}
function tab_(name){return SpreadsheetApp.openById(dbId_(name)).getSheetByName(name);}
function all_(name){
  const headers=SCHEMA_[name], sheet=tab_(name), end=sheet.getLastRow();
  require_(end<=CAPS_[name]+1,'QUOTA_EXCEEDED','Pilot storage cap reached. Contact the operator.');
  if(end<2)return [];
  return sheet.getRange(2,1,end-1,headers.length).getValues().map((cells,i)=>{
    const obj={_row:i+2};headers.forEach((key,j)=>obj[key]=String(cells[j]??''));return obj;
  }).filter(r=>r[headers[0]]!=='');
}
function put_(name,record){
  const headers=SCHEMA_[name],sheet=tab_(name);
  const row=record._row||sheet.getLastRow()+1;
  require_(row<=CAPS_[name]+1,'QUOTA_EXCEEDED','Pilot storage cap reached.');
  if(row>sheet.getMaxRows())sheet.insertRowsAfter(sheet.getMaxRows(),Math.min(100,CAPS_[name]+1-sheet.getMaxRows()));
  const end=String.fromCharCode(64+headers.length);
  const values=[headers.map(key=>String(record[key]??''))];
  Sheets.Spreadsheets.Values.update({values},dbId_(name),name+'!A'+row+':'+end+row,{valueInputOption:'RAW'});
  record._row=row;return record;
}
function one_(name,fn){return all_(name).find(fn);}
function rate_(actor,bucket,max,seconds){
  const hash=digest_(actor),slot=String(Math.floor(Date.now()/(seconds*1000)));
  let row=one_('RateLimits',r=>r.actor_hash===hash&&r.bucket===bucket);
  if(!row)row={actor_hash:hash,bucket,window_start:slot,count:'0'};
  if(row.window_start!==slot){row.window_start=slot;row.count='0';}
  if(Number(row.count)>=max)fail_('RATE_LIMITED','Please wait before trying again.',true);
  row.count=String(Number(row.count)+1);put_('RateLimits',row);
}
function text_(value,max,label,optional){
  if(value===undefined&&optional)return '';
  require_(typeof value==='string'&&value.length<=max&&(optional||value.trim().length>0),'INVALID_INPUT',label+' is invalid.');
  return value;
}
function id_(value){require_(typeof value==='string'&&/^[a-f0-9-]{36}$/.test(value),'INVALID_INPUT','Invalid ID.');return value;}
function username_(value){const u=text_(value,32,'Username').trim();require_(/^[A-Za-z0-9_]{3,32}$/.test(u),'INVALID_INPUT','Use 3–32 letters, digits or underscores.');return u;}
function number_(value,min,max){require_(Number.isInteger(value)&&value>=min&&value<=max,'INVALID_INPUT','Invalid number.');return value;}
function limitRows_(rows,limit){return rows.slice(0,limit);}
