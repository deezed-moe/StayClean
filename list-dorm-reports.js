const json=(status,body)=>({statusCode:status,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
exports.handler=async(event)=>{
  if(event.httpMethod!=='GET')return json(405,{error:'Method not allowed.'});
  const appScriptUrl=process.env.APPS_SCRIPT_URL,sharedToken=process.env.APPS_SCRIPT_SHARED_TOKEN;
  if(!appScriptUrl||!sharedToken)return json(503,{error:'Arkib belum disediakan dalam Netlify.'});
  try{const response=await fetch(appScriptUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'list-dorm-reports',token:sharedToken})});const text=await response.text();let result;try{result=JSON.parse(text)}catch{throw new Error('Apps Script returned a non-JSON response. Check its deployed /exec URL and access settings.')};if(!response.ok||!result.ok)throw new Error(result.error||'Tidak dapat memuatkan rekod.');return json(200,{reports:result.reports||[]})}catch(error){console.error(error);return json(500,{error:error.message||'Tidak dapat memuatkan arkib.'})}
};
