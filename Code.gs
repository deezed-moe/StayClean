const MONTHS_MS=['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'];
const HEADERS=['Submitted At','Report Date','Room Count','Room Results','Drive File ID','Drive Link','Drive Folder ID','Dormitory','PDF Generated','Evidence Folder ID'];
const TRACKING_HEADERS=['Submitted At','Report Date','Report ID','Asrama','Nama Kamar','Status Pemeriksaan','Bukti Drive Link','OPR Drive Link','Demerit Selesai?','Catatan Demerit'];

function doPost(e){
  try{
    const props=PropertiesService.getScriptProperties();
    const payload=JSON.parse((e&&e.postData&&e.postData.contents)||'{}');
    if(!props.getProperty('SHARED_TOKEN')||payload.token!==props.getProperty('SHARED_TOKEN'))return json({ok:false,error:'Unauthorized request.'});
    if(payload.action==='upload-dorm-report')return uploadDormReport(payload,props);
    if(payload.action==='list-dorm-reports')return listDormReports(props);
    if(payload.action==='download-dorm-report')return downloadDormReport(payload);
    return json({ok:false,error:'Unknown action.'});
  }catch(error){return json({ok:false,error:String(error.message||error)})}
}

function uploadDormReport(payload,props){
  const dormitory=String(payload.dormitory||'');
  const rooms=Array.isArray(payload.rooms)?payload.rooms:[];
  const pdfGenerated=payload.pdfGenerated===true;
  const pdfBase64=String(payload.pdfBase64||'');
  const evidencePhotos=Array.isArray(payload.evidencePhotos)?payload.evidencePhotos:[];
  if(!['ASPURA','ASPURI'].includes(dormitory))return json({ok:false,error:'Invalid dormitory choice.'});
  if(rooms.length<1||rooms.length>80)return json({ok:false,error:'Report must contain 1 to 80 rooms.'});
  const cleanRooms=[];
  for(const room of rooms){
    const name=String(room&&room.name||'').trim();
    const status=String(room&&room.status||'');
    if(!name||name.length>80||!['LEPAS PIAWAI','TIDAK MELEPASI PIAWAI'].includes(status))return json({ok:false,error:'Invalid room details.'});
    cleanRooms.push({name,status});
  }
  if(pdfGenerated){if(!pdfBase64.startsWith('JVBERi0')||pdfBase64.length>6000000)return json({ok:false,error:'Invalid or oversized PDF.'});}
  else if(evidencePhotos.length!==cleanRooms.length)return json({ok:false,error:'Each room must have one evidence photo.'});
  const folderId=props.getProperty('ROOT_FOLDER_ID'),spreadsheetId=props.getProperty('SPREADSHEET_ID');
  if(!folderId)return json({ok:false,error:'ROOT_FOLDER_ID is not configured.'});
  if(!spreadsheetId)return json({ok:false,error:'SPREADSHEET_ID is not configured.'});

  const reportSheets=getRecordsSheets(props),trackingSheet=getTrackingSheet(props);
  const now=new Date();
  const [year,month]=Utilities.formatDate(now,'Asia/Kuala_Lumpur','yyyy-MM').split('-');
  const folderName=year+' - '+MONTHS_MS[Number(month)-1];
  const rootFolder=DriveApp.getFolderById(folderId);
  const monthFolder=findOrCreateFolder(rootFolder,folderName);
  let pdfFile=null,evidenceFolder=null,savedRooms=cleanRooms;
  const stamp=Utilities.formatDate(now,'Asia/Kuala_Lumpur','yyyy-MM-dd-HHmmss');
  if(pdfGenerated){
    const bytes=Utilities.base64Decode(pdfBase64);
    if(bytes.length<100||bytes.length>4400000)return json({ok:false,error:'PDF is invalid or exceeds 4.4 MB.'});
    pdfFile=monthFolder.createFile(Utilities.newBlob(bytes,'application/pdf','Laporan-Disiplin-Asrama-'+stamp+'.pdf'));
  }else{
    evidenceFolder=monthFolder.createFolder('Bukti-'+stamp+'-'+Utilities.getUuid().slice(0,8));
    savedRooms=cleanRooms.map((room,index)=>{
      const encoded=String(evidencePhotos[index]&&evidencePhotos[index].dataBase64||'');
      if(!encoded.startsWith('/9j/')||encoded.length>5400000)throw new Error('Invalid JPEG evidence image.');
      const imageBytes=Utilities.base64Decode(encoded);
      if(imageBytes.length<4||imageBytes.length>4000000||imageBytes[0]!==-1||imageBytes[1]!==-40)throw new Error('Invalid or oversized JPEG evidence image.');
      const fileName='Kamar-'+room.name.replace(/[^A-Za-z0-9_-]/g,'-')+'.jpg';
      const imageFile=evidenceFolder.createFile(Utilities.newBlob(imageBytes,'image/jpeg',fileName));
      return {name:room.name,status:room.status,evidenceFileId:imageFile.getId(),evidenceDriveLink:imageFile.getUrl()};
    });
  }
  const reportId=Utilities.getUuid();
  const reportDate=Utilities.formatDate(now,'Asia/Kuala_Lumpur','yyyy-MM-dd');
  const row=[now,reportDate,savedRooms.length,JSON.stringify(savedRooms),pdfFile?pdfFile.getId():'',pdfFile?pdfFile.getUrl():'',monthFolder.getId(),dormitory,pdfGenerated,evidenceFolder?evidenceFolder.getId():''];
  const trackingRows=savedRooms.map(room=>[now,reportDate,reportId,dormitory,room.name,room.status,room.evidenceDriveLink||'',pdfFile?pdfFile.getUrl():'',false,'']);
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{reportSheets[dormitory].appendRow(row);trackingSheet.getRange(trackingSheet.getLastRow()+1,1,trackingRows.length,TRACKING_HEADERS.length).setValues(trackingRows)}finally{lock.releaseLock()}
  return json({ok:true,fileId:pdfFile?pdfFile.getId():'',driveLink:pdfFile?pdfFile.getUrl():'',monthFolder:folderName});
}

function listDormReports(props){
  const sheets=getRecordsSheets(props),allRows=[];
  [sheets.ASPURA,sheets.ASPURI].forEach(sheet=>allRows.push(...readReportRows(sheet).filter(row=>row[3]&&String(row[3])!=='[]')));
  const spreadsheetId=props.getProperty('SPREADSHEET_ID'),spreadsheet=SpreadsheetApp.openById(spreadsheetId);
  const legacyName=(props.getProperty('SHEET_NAME')||'Dorm Reports')+' - Previous Combined';
  const legacy=spreadsheet.getSheetByName(legacyName);
  if(legacy)allRows.push(...readReportRows(legacy).filter(row=>!['ASPURA','ASPURI'].includes(String(row[7]||''))&&row[3]&&String(row[3])!=='[]'));
  const reports=allRows.map(row=>{
    let rooms=[];try{rooms=JSON.parse(String(row[3]||'[]'))}catch(_){rooms=[]}
    return {id:String(row[4]||''),pdfGenerated:row[8]===true||Boolean(row[4]),submittedAt:row[0] instanceof Date?Utilities.formatDate(row[0],'Asia/Kuala_Lumpur',"yyyy-MM-dd'T'HH:mm:ss"):String(row[0]||''),dormitory:String(row[7]||'—'),rooms:Array.isArray(rooms)?rooms:[]};
  }).sort((a,b)=>b.submittedAt.localeCompare(a.submittedAt));
  return json({ok:true,reports:reports.slice(0,500)});
}

function downloadDormReport(payload){
  const fileId=String(payload.fileId||'');
  if(!/^[A-Za-z0-9_-]+$/.test(fileId))return json({ok:false,error:'Invalid Drive file ID.'});
  const file=DriveApp.getFileById(fileId);
  if(file.getMimeType()!==MimeType.PDF)return json({ok:false,error:'The Drive file is not a PDF.'});
  const bytes=file.getBlob().getBytes();
  if(bytes.length>4400000)return json({ok:false,error:'The PDF exceeds the allowed size.'});
  return json({ok:true,pdfBase64:Utilities.base64Encode(bytes)});
}

function getRecordsSheets(props){
  const spreadsheetId=props.getProperty('SPREADSHEET_ID');
  if(!spreadsheetId)throw new Error('SPREADSHEET_ID is not configured.');
  const spreadsheet=SpreadsheetApp.openById(spreadsheetId);
  const sheets={ASPURA:getOrCreateReportSheet(spreadsheet,'ASPURA'),ASPURI:getOrCreateReportSheet(spreadsheet,'ASPURI')};
  const baseName=props.getProperty('SHEET_NAME')||'Dorm Reports';
  const legacyArchiveName=baseName+' - Previous Combined';
  let legacy=spreadsheet.getSheetByName(baseName);
  const archived=spreadsheet.getSheetByName(legacyArchiveName);
  if(legacy&&legacy.getName()!=='ASPURA'&&legacy.getName()!=='ASPURI'){
    ensureReportHeaders(legacy,baseName);
    migrateLegacyRows(legacy,sheets);
    if(!archived)legacy.setName(legacyArchiveName);
  }
  return sheets;
}
function getOrCreateReportSheet(spreadsheet,name){let sheet=spreadsheet.getSheetByName(name);if(!sheet)sheet=spreadsheet.insertSheet(name);ensureReportHeaders(sheet,name);return sheet}
function ensureReportHeaders(sheet,name){
  if(sheet.getLastRow()===0){sheet.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);return}
  const columnCount=sheet.getLastColumn(),existing=sheet.getRange(1,1,1,columnCount).getDisplayValues()[0].map(value=>value.trim());
  if(columnCount===7&&HEADERS.slice(0,7).every((header,index)=>existing[index]===header))sheet.getRange(1,8,1,3).setValues([HEADERS.slice(7,10)]);
  else if(columnCount===8&&HEADERS.slice(0,8).every((header,index)=>existing[index]===header))sheet.getRange(1,9,1,2).setValues([HEADERS.slice(8,10)]);
  else if(columnCount===9&&HEADERS.slice(0,9).every((header,index)=>existing[index]===header))sheet.getRange(1,10).setValue(HEADERS[9]);
  else if(HEADERS.some((header,index)=>existing[index]!==header))throw new Error('The first row of the '+name+' tab must match the report headers in Code.gs.');
}
function readReportRows(sheet){const lastRow=sheet.getLastRow();return lastRow<2?[]:sheet.getRange(2,1,lastRow-1,HEADERS.length).getValues()}
function migrateLegacyRows(legacy,sheets){
  const rows=readReportRows(legacy),known={ASPURA:new Set(),ASPURI:new Set()};
  Object.keys(sheets).forEach(dorm=>readReportRows(sheets[dorm]).forEach(row=>known[dorm].add(reportRowKey(row))));
  rows.forEach(row=>{
    const dormitory=String(row[7]||'');if(!sheets[dormitory])return;
    const key=reportRowKey(row);if(known[dormitory].has(key))return;
    sheets[dormitory].appendRow(row);known[dormitory].add(key);
  });
}
function reportRowKey(row){return row[4]?String(row[4]):JSON.stringify([String(row[0]||''),String(row[1]||''),String(row[7]||''),String(row[3]||'')])}
function getTrackingSheet(props){
  const spreadsheetId=props.getProperty('TRACKING_SPREADSHEET_ID');
  if(!spreadsheetId)throw new Error('TRACKING_SPREADSHEET_ID is not configured. Create a separate tracking spreadsheet and add its ID in Apps Script properties.');
  const sheetName=props.getProperty('TRACKING_SHEET_NAME')||'Room Tracking';
  const spreadsheet=SpreadsheetApp.openById(spreadsheetId);
  let sheet=spreadsheet.getSheetByName(sheetName);
  if(!sheet)sheet=spreadsheet.insertSheet(sheetName);
  if(sheet.getLastRow()===0)sheet.getRange(1,1,1,TRACKING_HEADERS.length).setValues([TRACKING_HEADERS]);
  else{
    const existing=sheet.getRange(1,1,1,sheet.getLastColumn()).getDisplayValues()[0].map(value=>value.trim());
    if(TRACKING_HEADERS.some((header,index)=>existing[index]!==header))throw new Error('The first row of the '+sheetName+' tracking tab must match the tracking headers in Code.gs.');
  }
  const checkboxRule=SpreadsheetApp.newDataValidation().requireCheckbox().build();
  sheet.getRange(2,9,Math.max(sheet.getMaxRows()-1,1),1).setDataValidation(checkboxRule);
  return sheet;
}
function findOrCreateFolder(parent,name){const folders=parent.getFoldersByName(name);return folders.hasNext()?folders.next():parent.createFolder(name)}
function json(value){return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON)}
