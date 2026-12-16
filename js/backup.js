/* Jornada de Bia v31.1 - versioned backup and validation */
(() => {
  const BACKUP_VERSION = 4;
  const MAX_BYTES = 5 * 1024 * 1024;
  // O Base64 expande os dados cifrados em cerca de um terço.
  const MAX_ENCRYPTED_BYTES = 7 * 1024 * 1024;
  function checkSize(size,limit=MAX_BYTES) {
    if(size<=limit)return;
    const error=new Error('Backup acima do limite de 5 MiB de dados ou 7 MiB de arquivo criptografado. Nenhum dado foi substituído.');
    error.code='BACKUP_TOO_LARGE';
    throw error;
  }
  function checkPayload(payload){
    checkSize(new TextEncoder().encode(JSON.stringify(payload)).byteLength);
  }
  const CONFIG_KEYS = new Set(['symbolsData','voiceRate','voicePitch','autoSpeak','theme']);

  async function digest(text) {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,'0')).join('');
  }
  function download(text, filename) {
    const blob = new Blob([text], {type:'application/json'});
    const url = URL.createObjectURL(blob); const a=document.createElement('a');
    a.href=url; a.download=filename; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function validateData(d) {
    if (!d || typeof d !== 'object') throw new Error('Dados ausentes');
    if (!Array.isArray(d.symbolsData) || !Array.isArray(d.guardians)) throw new Error('Estrutura principal inválida');
    if (d.symbolsData.length > 2000 || d.guardians.length > 50) throw new Error('Quantidade de registros excedida');
    if (d.history && !Array.isArray(d.history)) throw new Error('Histórico inválido');
    if (d.favoriteIds && !Array.isArray(d.favoriteIds)) throw new Error('Favoritos inválidos');
    if (d.symbolUsage && typeof d.symbolUsage !== 'object') throw new Error('Uso de símbolos inválido');
    if(d.phraseUsage!==undefined&&(!d.phraseUsage||typeof d.phraseUsage!=='object'||Array.isArray(d.phraseUsage)||Object.values(d.phraseUsage).some(n=>!Number.isSafeInteger(n)||n<0)))throw new Error('Uso de frases inválido');
    if(d.moduleData!==undefined)JornadaModuleData.validate(d.moduleData);
    return true;
  }
  function minimalContact(row) {
    const text = value => typeof value === 'string' ? value : '';
    return {id:Number(row.id), name:text(row.name), phone:Number.isSafeInteger(row.phone) ? String(row.phone) : text(row.phone), isPrimary:!!row.isPrimary};
  }

  function minimizeGeneral(data) {
    const {medicalData,childProfile,...clean} = data;
    if (Array.isArray(clean.guardians)) clean.guardians = clean.guardians.map(minimalContact);
    if(clean.moduleData && Object.hasOwn(clean.moduleData,'jornadaBia:rfEvaluationData')){
      clean.moduleData=JornadaModuleData.summarizeTests(clean.moduleData);
    }
    return clean;
  }

  window.BackupService = {
    minimalContact,
    async export(data, opts={}) {
      const clean = opts.learningOnly ? data : opts.configurationOnly ? Object.fromEntries(Object.entries(data).filter(([k])=>CONFIG_KEYS.has(k))) : minimizeGeneral(data);
      const payload = { app:'A Jornada de Bia', appVersion:'31.1.0', backupVersion:BACKUP_VERSION, type:opts.learningOnly?'learning':opts.configurationOnly?'configuration':'full', exportedAt:new Date().toISOString(), data:clean };
      if(opts.learningOnly)delete payload.exportedAt;
      payload.integrity = await digest(JSON.stringify(payload));
      if (typeof opts.password !== 'string' || opts.password.length < 8) throw new Error('Backup protegido exige uma senha com pelo menos 8 caracteres');
      if(opts.learningOnly)JornadaModuleData.validateLearning(clean);
      else if(!opts.configurationOnly)validateData(clean);
      checkPayload(payload);
      const text=JSON.stringify(await BackupCrypto.encrypt(payload, opts.password),null,2);
      checkSize(text.length,MAX_ENCRYPTED_BYTES);
      const suffix=opts.learningOnly?'aprendizado':opts.preImport?'pre-import':(opts.configurationOnly?'config':'completo');
      if(opts.canDownload&&!opts.canDownload())return null;
      if(opts.prepareFile)return new File([text], 'copia-protegida.json', {type:'application/json'});
      download(text, opts.learningOnly?'jornada-bia-aprendizado.json':`jornada-bia-backup-${suffix}-${new Date().toISOString().slice(0,10)}.json`);
      return payload;
    },
    async readAndValidate(file,requestPassword) {
      checkSize(file.size,MAX_ENCRYPTED_BYTES);
      const text=await file.text(); checkSize(text.length,MAX_ENCRYPTED_BYTES);
      let p=JSON.parse(text);
      const protectedFile=p.encrypted===true;
      if(p.encrypted){
        if(!window.BackupCrypto) throw new Error('Módulo de criptografia indisponível');
        const password=await requestPassword();
        if(password===null)return null;
        p=await BackupCrypto.decrypt(p,password);
        checkPayload(p);
      } else checkSize(file.size);
      if (!p || typeof p!=='object' || !p.data) throw new Error('Formato inválido');
      if (!['full','configuration','learning'].includes(p.type || 'full')) throw new Error('Tipo de backup inválido');
      if (p.backupVersion && p.backupVersion > BACKUP_VERSION) throw new Error('Versão de backup não suportada');
      if (p.integrity) {
        const copy={...p}; delete copy.integrity;
        if (await digest(JSON.stringify(copy)) !== p.integrity) throw new Error('Integridade inválida');
      }
      if(p.type==='learning'){
        if(!protectedFile || p.app!=='A Jornada de Bia' || !p.integrity)throw new Error('Aprendizado exige arquivo protegido');
        JornadaModuleData.validateLearning(p.data);
        return p;
      }
      if (p.type === 'configuration') {
        if (!Array.isArray(p.data.symbolsData)) throw new Error('Configuração inválida');
        p.data=Object.fromEntries(Object.entries(p.data).filter(([key])=>CONFIG_KEYS.has(key)));
      } else { validateData(p.data); }
      p.data = minimizeGeneral(p.data);
      return p;
    },
    validateData
  };
})();
