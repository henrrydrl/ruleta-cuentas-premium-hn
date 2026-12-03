/**
 * RUleta Cuentas Premium HN - backend independiente.
 * No reemplaza ni modifica el Apps Script de cobros.
 */
const SPREADSHEET_ID = '1YtMulWThcj_oRdCF1BaDV-1hEMPkW06vLrfksMgMrzA';
// telCol conserva los índices JavaScript indicados: 5 = sexta columna; 4 = quinta.
const TABS = [
  {name:'Cuentas Completas',telCol:5},
  {name:'Perfiles Netflix',telCol:5},
  {name:'Perfiles Disney',telCol:4},
  {name:'Perfiles Prime',telCol:4},
  {name:'Hbo Max',telCol:5},
  {name:'Paramount Plus',telCol:5},
  {name:'VIX',telCol:4},
  {name:'YouTube',telCol:4},
  {name:'Crunchyroll',telCol:5},
  {name:'Spotify',telCol:5}
];
function doGet(e){
  const p=(e&&e.parameter)||{},callback=String(p.callback||''),action=String(p.action||'check'),phone=normalizePhone_(p.phone||'');
  let result;
  try{
    if(!/^\d{8}$/.test(phone)) result={ok:false,message:'Ingresa un número válido de Honduras (8 dígitos).'};
    else if(action==='check') result=checkCustomer_(phone);
    else if(action==='claim') result=claimSpin_(phone);
    else result={ok:false,message:'Solicitud no válida.'};
  }catch(err){console.error(err);result={ok:false,message:'No se pudo verificar. Intenta nuevamente.'};}
  const json=JSON.stringify(result).replace(/</g,'\\u003c');
  if(callback&&/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) return ContentService.createTextOutput(callback+'('+json+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
function checkCustomer_(phone){
  if(!findCustomer_(phone))return {ok:true,eligible:false,message:'No encontramos ese número entre nuestros clientes registrados.'};
  const used=PropertiesService.getScriptProperties().getProperty(spinKey_(phone))==='1';
  return used?{ok:true,eligible:true,used:true,message:'Este número ya realizó su giro.'}:{ok:true,eligible:true,used:false,message:'Cliente verificado. Ya puedes girar.'};
}
function claimSpin_(phone){
  const lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    if(!findCustomer_(phone))return {ok:true,claimed:false,message:'No encontramos ese número entre nuestros clientes registrados.'};
    const props=PropertiesService.getScriptProperties(),key=spinKey_(phone);
    if(props.getProperty(key)==='1')return {ok:true,claimed:false,message:'Este número ya realizó su giro.'};
    // Solo se almacena una marca privada. No se guarda premio, código ni resultado.
    props.setProperty(key,'1');return {ok:true,claimed:true,message:'Participación autorizada.'};
  }finally{lock.releaseLock();}
}
function findCustomer_(phone){
  const ss=SpreadsheetApp.openById(SPREADSHEET_ID);
  for(const cfg of TABS){
    const sh=ss.getSheetByName(cfg.name);if(!sh||sh.getLastRow()<2)continue;
    const vals=sh.getRange(2,cfg.telCol+1,sh.getLastRow()-1,1).getDisplayValues();
    for(const row of vals)if(normalizePhone_(row[0])===phone)return true;
  }
  return false;
}
function normalizePhone_(v){let d=String(v||'').replace(/\D/g,'');if(d.startsWith('504')&&d.length===11)d=d.slice(3);return d;}
function spinKey_(phone){const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,phone,Utilities.Charset.UTF_8);return 'cphn_spin_2026_'+Utilities.base64EncodeWebSafe(bytes).replace(/=+$/,'');}
