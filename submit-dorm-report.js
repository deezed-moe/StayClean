const json=(status,body)=>({statusCode:status,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
async function readAppsScriptJson(response){const text=await response.text();try{return JSON.parse(text)}catch{throw new Error('Apps Script returned a non-JSON response. Check the deployed /exec URL and access settings.')}}
exports.handler=async(event)=>{
  if(event.httpMethod!=='POST')return json(405,{error:'Method not allowed.'});
  try{
    const {dormitory,rooms,pdfGenerated,pdfBase64,evidencePhotos}=JSON.parse(event.body||'{}');
    if(!['ASPURA','ASPURI'].includes(dormitory))return json(400,{error:'Pilih ASPURA atau ASPURI.'});
    if(!Array.isArray(rooms)||rooms.length<1||rooms.length>80)return json(400,{error:'Laporan mesti mengandungi antara 1 hingga 80 kamar.'});
    for(const room of rooms){if(!room||typeof room.name!=='string'||!room.name.trim()||room.name.length>80)return json(400,{error:'Nama kamar tidak sah.'});if(!['LEPAS PIAWAI','TIDAK MELEPASI PIAWAI'].includes(room.status))return json(400,{error:'Status kamar tidak sah.'})}
    if(typeof pdfGenerated!=='boolean')return json(400,{error:'Pilih kaedah penghantaran laporan.'});
    if(pdfGenerated){if(typeof pdfBase64!=='string'||pdfBase64.length>6_000_000)return json(413,{error:'Fail PDF terlalu besar.'});const pdf=Buffer.from(pdfBase64,'base64');if(pdf.length<100||pdf.length>4_400_000||pdf.subarray(0,5).toString()!=='%PDF-')return json(400,{error:'Fail PDF tidak sah atau melebihi had 4.4 MB.'})}
    else{if(!Array.isArray(evidencePhotos)||evidencePhotos.length!==rooms.length)return json(400,{error:'Setiap kamar mesti mempunyai gambar bukti.'});let total=0;for(const photo of evidencePhotos){if(!photo||typeof photo.dataBase64!=='string'||photo.dataBase64.length>5_400_000)return json(400,{error:'Gambar bukti tidak sah.'});const bytes=Buffer.from(photo.dataBase64,'base64');total+=bytes.length;if(bytes.length<4||bytes.subarray(0,2).toString('hex')!=='ffd8')return json(400,{error:'Gambar bukti mesti dalam format JPEG.'})}if(total>4_000_000)return json(413,{error:'Jumlah saiz gambar bukti melebihi had 4 MB.'})}
    const appScriptUrl=process.env.APPS_SCRIPT_URL,sharedToken=process.env.APPS_SCRIPT_SHARED_TOKEN;
    if(!appScriptUrl||!sharedToken)return json(503,{error:'Netlify belum mempunyai tetapan Apps Script.'});
    const response=await fetch(appScriptUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'upload-dorm-report',token:sharedToken,dormitory,rooms,pdfGenerated,pdfBase64,evidencePhotos})});
    const result=await readAppsScriptJson(response);if(!response.ok||!result.ok)throw new Error(result.error||'Google Drive atau Sheets tidak dapat menyimpan laporan.');
    return json(200,{ok:true,monthFolder:result.monthFolder});
  }catch(error){console.error(error);return json(500,{error:error.message||'Ralat pelayan semasa menyimpan laporan.'})}
};
