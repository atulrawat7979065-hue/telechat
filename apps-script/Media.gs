// Private pilot media. No public Drive links or Drive file IDs leave the server.
const MIME_={'image/png':['png'],'image/jpeg':['jpg','jpeg'],'application/pdf':['pdf'],'text/plain':['txt']};
function validFile_(mime,name,bytes){
  const ext=name.split('.').pop().toLowerCase(),b=bytes.map(x=>x&255);
  require_(Object.prototype.hasOwnProperty.call(MIME_,mime)&&MIME_[mime].includes(ext),'INVALID_INPUT','Only PNG, JPG, PDF and TXT are accepted.');
  require_(bytes.length>0&&bytes.length<=LIMIT_,'PAYLOAD_TOO_LARGE','File must be between 1 byte and 5 MiB.');
  if(mime==='image/png')require_([137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v),'INVALID_INPUT','Invalid PNG signature.');
  if(mime==='image/jpeg')require_(b[0]===255&&b[1]===216&&b[2]===255,'INVALID_INPUT','Invalid JPEG signature.');
  if(mime==='application/pdf')require_([37,80,68,70,45].every((v,i)=>b[i]===v),'INVALID_INPUT','Invalid PDF signature.');
  if(mime==='text/plain')require_(!b.includes(0),'INVALID_INPUT','Invalid text file.');
}
function upload_(u,d){
  const chat=member_(u,d.chatId),name=text_(d.name,150,'Filename').replace(/[\\/\x00-\x1f]/g,'_'),mime=text_(d.mime,100,'File type'),base64=text_(d.base64,Math.ceil(LIMIT_/3)*4,'File');
  require_(/^[A-Za-z0-9+/]+={0,2}$/.test(base64)&&base64.length%4===0,'INVALID_INPUT','Invalid file encoding.');
  const bytes=Utilities.base64Decode(base64);validFile_(mime,name,bytes);
  lock_(()=>rate_(u.id,'upload',5,300));
  const folder=DriveApp.getFolderById(props_().getProperty('TEMP_FOLDER_ID'));
  const file=folder.createFile(Utilities.newBlob(bytes,mime,name));
  try{
    // Do not call setSharing: a dedicated private folder with no external collaborators is required.
    const attachment=lock_(()=>{
      member_(u,chat.id);
      return put_('Attachments',{id:ID_(),owner_id:u.id,chat_id:chat.id,drive_file_id:file.getId(),display_name:name,mime_type:mime,bytes:bytes.length,sha256:hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes)),created_at:ISO_(),status:'STORED'});
    });
    return {id:attachment.id,name,mime,bytes:bytes.length};
  }catch(e){file.setTrashed(true);throw e;}
}
function download_(u,d){
  const id=id_(d.attachmentId);
  lock_(()=>rate_(u.id,'download',20,60));
  const a=one_('Attachments',r=>r.id===id&&r.status==='STORED');
  require_(a,'FORBIDDEN','Attachment unavailable.');
  member_(u,a.chat_id);
  const linked=one_('Messages',m=>m.chat_id===a.chat_id&&m.attachment_id===id);
  require_(linked||a.owner_id===u.id,'FORBIDDEN','Attachment unavailable.');
  const file=DriveApp.getFileById(a.drive_file_id),bytes=file.getBlob().getBytes();
  require_(bytes.length===Number(a.bytes)&&bytes.length<=LIMIT_&&hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes))===a.sha256,'INTERNAL','File integrity check failed.');
  return {name:a.display_name,mime:a.mime_type,base64:Utilities.base64Encode(bytes)};
}
