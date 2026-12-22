// Run setup_ from the Apps Script editor as the dedicated operator. Never expose it by RPC.
function setup_(){
  const p=props_();const existing=['ROOT_FOLDER_ID','CORE_DB_ID','MESSAGE_DB_ID','MEDIA_FOLDER_ID','TEMP_FOLDER_ID','BACKUPS_FOLDER_ID'];
  const preset=existing.filter(k=>p.getProperty(k));
  if(preset.length){if(preset.length!==existing.length)throw new Error('Partial setup configuration. Inspect and repair manually; do not create duplicate stores.');return 'Already initialized. Review private Drive permissions.';}
  const root=DriveApp.createFolder('TeleChat_Data');
  const coreFolder=root.createFolder('Core'),media=root.createFolder('Media'),temp=media.createFolder('Temp'),backups=root.createFolder('Backups');
  media.createFolder('Chats');media.createFolder('Avatars');
  const core=SpreadsheetApp.create('TeleChat Core - private'),msg=SpreadsheetApp.create('TeleChat Messages - private');
  DriveApp.getFileById(core.getId()).moveTo(coreFolder);DriveApp.getFileById(msg.getId()).moveTo(coreFolder);
  [core,msg].forEach(book=>{
    const base=book.getSheets()[0];
    Object.keys(SCHEMA_).filter(name=>(name==='Messages')===(book.getId()===msg.getId())).forEach(name=>{
      const sh=book.insertSheet(name);sh.getRange(1,1,1,SCHEMA_[name].length).setValues([SCHEMA_[name]]);sh.setFrozenRows(1);
      sh.getRange(1,1,1,SCHEMA_[name].length).setFontWeight('bold');
    });
    book.deleteSheet(base);
  });
  p.setProperties({ROOT_FOLDER_ID:root.getId(),CORE_DB_ID:core.getId(),MESSAGE_DB_ID:msg.getId(),MEDIA_FOLDER_ID:media.getId(),TEMP_FOLDER_ID:temp.getId(),BACKUPS_FOLDER_ID:backups.getId(),PILOT_ENABLED:'false'});
  put_('SchemaVersion',{version:'0.1.0',applied_at:ISO_()});
  return 'Created private stores. Set OAuth configuration and enable the restricted pilot only after reviewing sharing.';
}
// Manual operator maintenance; delete expired login/session rows and old orphan files only after confirming a backup.
function cleanup_(){
  return lock_(()=>{
    ['LoginAttempts','Sessions'].forEach(name=>{const rows=all_(name).filter(r=>Date.parse(r.expires_at)<Date.now()-86400000);rows.sort((a,b)=>b._row-a._row).forEach(r=>tab_(name).deleteRow(r._row));});
    return 'Expired login/session records cleaned. Drive orphan cleanup requires manual review in this spike.';
  });
}
