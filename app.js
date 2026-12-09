const form=document.querySelector('#report-form');
const roomsList=document.querySelector('#rooms-list');
const generateButton=document.querySelector('#generate-opr');
const submitWithoutButton=document.querySelector('#submit-without-opr');
const formStatus=document.querySelector('#form-status');
const historyList=document.querySelector('#history-list');
const historyStatus=document.querySelector('#history-status');
const roomEntries=[];
const maxImageSize=12*1024*1024;
let selectedDormitory=null;
document.querySelectorAll('[data-dormitory]').forEach(button=>button.addEventListener('click',()=>{
  selectedDormitory=button.dataset.dormitory;
  document.querySelectorAll('[data-dormitory]').forEach(option=>{const active=option===button;option.classList.toggle('selected',active);option.setAttribute('aria-pressed',String(active))});
}));

function createRoomCard(){
  const card=document.createElement('section');card.className='room-card';
  const heading=document.createElement('div');heading.className='room-card-heading';
  const title=document.createElement('h3');title.className='room-title';title.textContent='KAMAR (Nama belum dimasukkan)';
  const remove=document.createElement('button');remove.type='button';remove.className='remove-room';remove.textContent='Buang kamar';remove.hidden=roomEntries.length===0;
  heading.append(title,remove);

  const fields=document.createElement('div');fields.className='room-fields';
  const nameField=document.createElement('div');nameField.className='field';
  const nameLabel=document.createElement('label');nameLabel.textContent='NAMA KAMAR';
  const nameInput=document.createElement('input');nameInput.className='room-name';nameInput.type='text';nameInput.maxLength=80;nameInput.placeholder='Contoh: Q2-B9';nameInput.required=true;nameInput.autocomplete='off';nameInput.style.textTransform='uppercase';
  nameLabel.append(nameInput);nameField.append(nameLabel);

  const statusField=document.createElement('div');statusField.className='field status-field';
  const statusLabel=document.createElement('span');statusLabel.className='field-label';statusLabel.textContent='STATUS';
  const options=document.createElement('div');options.className='status-options';
  const passButton=document.createElement('button');passButton.type='button';passButton.className='status-button pass';passButton.textContent='LEPAS PIAWAI';passButton.setAttribute('aria-pressed','false');
  const failButton=document.createElement('button');failButton.type='button';failButton.className='status-button fail';failButton.textContent='TIDAK MELEPASI PIAWAI';failButton.setAttribute('aria-pressed','false');
  options.append(passButton,failButton);statusField.append(statusLabel,options);

  const evidenceField=document.createElement('div');evidenceField.className='field evidence-field';
  const evidenceLabel=document.createElement('span');evidenceLabel.className='field-label';evidenceLabel.textContent='MUAT NAIK GAMBAR BUKTI';
  const picker=document.createElement('label');picker.className='evidence-picker';
  const photoInput=document.createElement('input');photoInput.className='evidence-input';photoInput.type='file';photoInput.accept='image/jpeg,image/png,image/webp';photoInput.setAttribute('aria-label','Pilih gambar bukti untuk kamar');
  const pickerIcon=document.createElement('span');pickerIcon.className='picker-icon';pickerIcon.setAttribute('aria-hidden','true');pickerIcon.textContent='＋';
  const pickerText=document.createElement('span');pickerText.className='picker-copy';pickerText.textContent='Pilih gambar bukti';
  const fileName=document.createElement('span');fileName.className='picker-filename';fileName.textContent='JPG, PNG atau WebP';
  picker.append(photoInput,pickerIcon,pickerText,fileName);
  const hint=document.createElement('p');hint.className='field-hint';hint.textContent='Satu gambar bagi setiap kamar. Gambar boleh dipratonton semasa sesi ini.';
  const preview=document.createElement('img');preview.className='image-preview';preview.alt='Pratonton gambar bukti';
  evidenceField.append(evidenceLabel,picker,hint,preview);
  fields.append(nameField,statusField,evidenceField);
  card.append(heading,fields);roomsList.append(card);

  const entry={card,title,nameInput,photoInput,preview,status:null,photo:null,previewUrl:null};roomEntries.push(entry);
  nameInput.addEventListener('input',()=>{const start=nameInput.selectionStart,end=nameInput.selectionEnd,upper=nameInput.value.toLocaleUpperCase('ms-MY');if(nameInput.value!==upper){nameInput.value=upper;nameInput.setSelectionRange(start,end)}title.textContent='KAMAR '+(nameInput.value.trim()||'(Nama belum dimasukkan)');photoInput.setAttribute('aria-label','Pilih gambar bukti bagi '+(nameInput.value.trim()||'kamar'))});
  function chooseStatus(value){entry.status=value;for(const [button,state] of [[passButton,'LEPAS PIAWAI'],[failButton,'TIDAK MELEPASI PIAWAI']]){const active=state===value;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active))}}
  passButton.addEventListener('click',()=>chooseStatus('LEPAS PIAWAI'));
  failButton.addEventListener('click',()=>chooseStatus('TIDAK MELEPASI PIAWAI'));
  photoInput.addEventListener('change',()=>{
    const file=photoInput.files?.[0];entry.photo=null;fileName.textContent='JPG, PNG atau WebP';picker.classList.remove('has-file');
    if(entry.previewUrl){URL.revokeObjectURL(entry.previewUrl);entry.previewUrl=null}
    preview.removeAttribute('src');preview.classList.remove('visible');
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>maxImageSize){photoInput.value='';formStatus.textContent=file.size>maxImageSize?'Gambar terlalu besar. Had maksimum ialah 12 MB.':'Pilih gambar JPG, PNG atau WebP.';formStatus.className='form-status error';return}
    entry.photo=file;fileName.textContent=file.name;picker.classList.add('has-file');entry.previewUrl=URL.createObjectURL(file);preview.src=entry.previewUrl;preview.classList.add('visible');formStatus.textContent='';formStatus.className='form-status';
  });
  remove.addEventListener('click',()=>{
    if(roomEntries.length<=1)return;
    if(entry.previewUrl)URL.revokeObjectURL(entry.previewUrl);
    const index=roomEntries.indexOf(entry);if(index>=0)roomEntries.splice(index,1);card.remove();
    roomEntries.forEach((item,i)=>{const removeButton=item.card.querySelector('.remove-room');removeButton.hidden=i===0});
  });
  return entry;
}
createRoomCard();
document.querySelector('#add-room').addEventListener('click',()=>{createRoomCard();roomEntries.at(-1).nameInput.focus()});

function imageAsJpeg(file,maxDimension=1400,quality=.76){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Tidak dapat membaca gambar bukti.'));reader.onload=()=>{const image=new Image();image.onerror=()=>reject(new Error('Format gambar tidak dapat dibaca.'));image.onload=()=>{const scale=Math.min(1,maxDimension/Math.max(image.width,image.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));const context=canvas.getContext('2d');context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',quality))};image.src=reader.result};reader.readAsDataURL(file)})}
function addContained(doc,data,x,y,w,h){const dim=doc.getImageProperties(data),scale=Math.min(w/dim.width,h/dim.height),iw=dim.width*scale,ih=dim.height*scale;doc.addImage(data,'JPEG',x+(w-iw)/2,y+(h-ih)/2,iw,ih,undefined,'FAST')}
function makePdf(dormitory,rooms,photos,dateLabel){
  const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
  const logo=document.querySelector('.crest');if(!logo.complete||!logo.naturalWidth)throw new Error('Logo sekolah belum dimuat. Muat semula halaman dan cuba lagi.');
  for(let pageStart=0;pageStart<rooms.length;pageStart+=2){
    if(pageStart)doc.addPage();
    doc.setDrawColor(143,91,53);doc.setLineWidth(.45);doc.roundedRect(10,10,190,277,2,2);
    doc.addImage(logo,'PNG',17,15,17,23,undefined,'FAST');
    doc.setTextColor(126,63,19);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text('SEKOLAH MENENGAH SAINS TUANKU JAAFAR',39,21);
    doc.setTextColor(63,34,16);doc.setFontSize(16);doc.text('LAPORAN DISIPLIN ASRAMA',39,31);
    doc.setFillColor(244,119,33);doc.roundedRect(17,42,176,10,1.5,1.5,'F');doc.setTextColor(255,245,222);doc.setFontSize(10);doc.text('REKOD PEMERIKSAAN KEBERSIHAN',105,48.5,{align:'center'});
    doc.setTextColor(103,77,57);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text('Asrama: '+dormitory+'  ·  Tarikh laporan: '+dateLabel,18,60);doc.text('Halaman '+(Math.floor(pageStart/2)+1)+' daripada '+Math.ceil(rooms.length/2),192,60,{align:'right'});
    for(let slot=0;slot<2;slot++){
      const index=pageStart+slot;if(index>=rooms.length)break;
      const room=rooms[index],y=68+slot*103;
      doc.setDrawColor(212,190,164);doc.setFillColor(255,250,242);doc.roundedRect(17,y,176,95,2,2,'FD');
      doc.setTextColor(134,69,28);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text('KAMAR '+(index+1)+' DARIPADA '+rooms.length,23,y+9);
      doc.setTextColor(58,39,25);doc.setFontSize(15);doc.text(doc.splitTextToSize(room.name,104),23,y+21);
      const isPass=room.status==='LEPAS PIAWAI';doc.setFillColor(...(isPass?[39,118,76]:[182,61,49]));doc.roundedRect(23,y+31,101,12,1.5,1.5,'F');doc.setTextColor(255,255,255);doc.setFontSize(8.5);doc.text(room.status,73.5,y+39,{align:'center'});
      doc.setTextColor(96,55,28);doc.setFontSize(8);doc.text('GAMBAR BUKTI',73.5,y+51,{align:'center'});
      doc.setDrawColor(212,190,164);doc.roundedRect(130,y+8,56,79,1.5,1.5);addContained(doc,photos[index],132,y+10,52,75);
    }
    doc.setTextColor(128,105,82);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text('Rekod dijana secara digital · SMSTJ',105,279,{align:'center'});
  }
  return doc;
}
function formatDate(value){if(!value)return '—';const d=new Date(value);return Number.isNaN(d.getTime())?String(value):new Intl.DateTimeFormat('ms-MY',{dateStyle:'medium',timeStyle:'short'}).format(d)}
function safeFilePart(value){return String(value||'laporan').normalize('NFKD').replace(/[^\p{L}\p{N}-]+/gu,'-').replace(/^-|-$/g,'').slice(0,60)||'laporan'}
function makeButton(label,className){const b=document.createElement('button');b.type='button';b.className=className;b.textContent=label;return b}
async function downloadReport(id,button){button.disabled=true;try{const response=await fetch('/.netlify/functions/download-dorm-report?recordId='+encodeURIComponent(id));if(!response.ok){let message='Muat turun laporan gagal.';try{message=(await response.json()).error||message}catch{}throw new Error(message)}const blob=await response.blob(),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='Laporan-Disiplin-Asrama.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}catch(error){historyStatus.textContent=error.message;historyStatus.classList.add('error')}finally{button.disabled=false}}
function renderHistory(reports){historyList.replaceChildren();if(!reports.length){const empty=document.createElement('div');empty.className='history-empty';empty.textContent='Belum ada laporan dihantar.';historyList.append(empty);return}reports.forEach(report=>{const card=document.createElement('article');card.className='history-card';const head=document.createElement('div');head.className='history-card-head';const meta=document.createElement('div');const date=document.createElement('div');date.className='history-date';date.textContent=formatDate(report.submittedAt);const count=document.createElement('span');count.className='history-count';count.textContent='ASRAMA '+report.dormitory+' · '+report.rooms.length+' kamar';meta.append(date,count);head.append(meta);if(report.pdfGenerated){const dl=makeButton('Muat turun PDF','download-report');dl.addEventListener('click',()=>downloadReport(report.id,dl));head.append(dl)}else{const note=document.createElement('span');note.className='history-count';note.textContent='Gambar bukti disimpan di Google Drive';head.append(note)}const list=document.createElement('ul');list.className='history-rooms';report.rooms.forEach(room=>{const item=document.createElement('li');item.className='history-room';const name=document.createElement('strong');name.textContent=room.name;const tag=document.createElement('span');tag.className='status-tag '+(room.status==='LEPAS PIAWAI'?'pass':'fail');tag.textContent=room.status;item.append(name,tag);list.append(item)});card.append(head,list);historyList.append(card)})}
async function loadHistory(){historyStatus.textContent='Memuatkan rekod…';historyStatus.classList.remove('error');try{const response=await fetch('/.netlify/functions/list-dorm-reports');if(response.status===503){historyStatus.textContent='Arkib belum disambungkan. Semak tetapan Apps Script dan Netlify.';historyList.replaceChildren();return}const result=await response.json();if(!response.ok)throw new Error(result.error||'Tidak dapat memuatkan rekod.');renderHistory(result.reports||[]);historyStatus.textContent=(result.reports||[]).length+' laporan dalam rekod.'}catch(error){historyStatus.textContent='Rekod tidak dapat dimuatkan. '+(error.message||'Cuba muat semula.');historyStatus.classList.add('error')}}
document.querySelector('#refresh-history').addEventListener('click',loadHistory);
async function submitReport(generatePdf,activeButton){
  formStatus.textContent='';formStatus.className='form-status';
  if(!selectedDormitory){formStatus.textContent='Pilih ASPURA atau ASPURI dahulu.';formStatus.className='form-status error';document.querySelector('.dormitory-select').scrollIntoView({behavior:'smooth',block:'center'});return}
  const missing=roomEntries.find((entry)=>!entry.nameInput.value.trim()||!entry.status||!entry.photo);
  if(missing){formStatus.textContent=!missing.nameInput.value.trim()?'Masukkan nama bagi setiap kamar.':!missing.status?'Pilih status bagi setiap kamar.':'Muat naik satu gambar bukti bagi setiap kamar.';formStatus.className='form-status error';missing.card.scrollIntoView({behavior:'smooth',block:'center'});return}
  [generateButton,submitWithoutButton].forEach(button=>button.disabled=true);activeButton.classList.add('loading');let downloaded=false;
  try{
    const dormitory=selectedDormitory,rooms=roomEntries.map(entry=>({name:entry.nameInput.value.trim().toLocaleUpperCase('ms-MY'),status:entry.status}));
    const photos=await Promise.all(roomEntries.map(entry=>imageAsJpeg(entry.photo,generatePdf ? 1400 : 960,generatePdf ? 0.76 : 0.58)));
    const submittedAt=new Date();let payload={dormitory,rooms,pdfGenerated:generatePdf};
    if(generatePdf){
      const dateLabel=new Intl.DateTimeFormat('ms-MY',{dateStyle:'medium',timeStyle:'short'}).format(submittedAt),pdf=makePdf(dormitory,rooms,photos,dateLabel),blob=pdf.output('blob');
      pdf.save('Laporan-Disiplin-Asrama-'+dormitory+'-'+submittedAt.toISOString().slice(0,10)+'-'+safeFilePart(rooms[0].name)+'.pdf');downloaded=true;
      if(blob.size>4_400_000)throw new Error('PDF telah dimuat turun tetapi melebihi had arkib 4.4 MB. Cuba dengan gambar yang lebih kecil.');
      payload.pdfBase64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(new Error('Tidak dapat menyediakan fail PDF.'));reader.readAsDataURL(blob)});
      formStatus.textContent='PDF dimuat turun. Menyimpan rekod ke Google Drive dan Sheets…';
    }else{
      payload.evidencePhotos=photos.map((photo,index)=>({name:rooms[index].name,dataBase64:photo.split(',')[1]}));
      const totalBytes=payload.evidencePhotos.reduce((sum,item)=>sum+Math.floor(item.dataBase64.length*.75),0);
      if(totalBytes>4_000_000)throw new Error('Jumlah saiz gambar terlalu besar untuk satu penghantaran. Cuba gambar yang lebih kecil atau hantar kamar dalam beberapa bahagian.');
      formStatus.textContent='Menyimpan rekod dan gambar bukti ke Google Drive dan Sheets…';
    }
    const response=await fetch('/.netlify/functions/submit-dorm-report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok)throw new Error(result.error||'Tidak dapat menyimpan laporan.');
    formStatus.textContent=generatePdf?'Laporan berjaya disimpan ke Google Drive dan rekod telah dikemas kini.':'Laporan dan gambar bukti berjaya disimpan ke Google Drive dan rekod telah dikemas kini.';formStatus.className='form-status success';
    await loadHistory();roomEntries.slice(1).forEach(entry=>{if(entry.previewUrl)URL.revokeObjectURL(entry.previewUrl);entry.card.remove()});
    roomEntries.slice(1).forEach(entry=>{const index=roomEntries.indexOf(entry);if(index>=0)roomEntries.splice(index,1)});
    const first=roomEntries[0];if(first){if(first.previewUrl)URL.revokeObjectURL(first.previewUrl);first.nameInput.value='';first.nameInput.dispatchEvent(new Event('input'));first.status=null;first.card.querySelectorAll('.status-button').forEach(button=>{button.classList.remove('selected');button.setAttribute('aria-pressed','false')});first.photoInput.value='';first.photo=null;first.previewUrl=null;first.preview.removeAttribute('src');first.preview.classList.remove('visible');const picker=first.card.querySelector('.evidence-picker');picker.classList.remove('has-file');picker.querySelector('.picker-filename').textContent='JPG, PNG atau WebP'}
  }catch(error){formStatus.textContent=downloaded?'PDF telah dimuat turun, tetapi arkib gagal menyimpan laporan: '+(error.message||'Sila cuba lagi.'):error.message||'Ralat berlaku. Sila cuba lagi.';formStatus.className='form-status error'}finally{[generateButton,submitWithoutButton].forEach(button=>button.disabled=false);activeButton.classList.remove('loading')}
}
generateButton.addEventListener('click',()=>submitReport(true,generateButton));
submitWithoutButton.addEventListener('click',()=>submitReport(false,submitWithoutButton));
form.addEventListener('submit',event=>{event.preventDefault();submitReport(true,generateButton)});
loadHistory();
