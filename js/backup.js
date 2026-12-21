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
  const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
  const text = value => typeof value === 'string';
  const integer = value => Number.isSafeInteger(value) && value >= 0;
  const id = value => text(value) && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
  const numericId = value => Number.isSafeInteger(value) && value > 0;
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  const optional = (value, test) => value === undefined || test(value);
  const list = (value, test, max=5000) => Array.isArray(value) && value.length <= max && value.every(test);
  const unique = (rows, key) => new Set(rows.map(key)).size === rows.length;
  const dict = (value, test) => record(value) && Object.values(value).every(test);
  const counts = value => dict(value, integer);
  const picture = p => p === null || (record(p) && numericId(p.id) && p.id<10000000 &&
    text(p.image) && p.image.length<=252000 && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(p.image));
  const symbol = s => record(s) && id(s.id) && text(s.label) && text(s.emoji) && text(s.category) &&
    optional(s.pictogram,picture) && optional(s.custom,v=>typeof v==='boolean');
  const guardian = g => record(g) && (numericId(g.id) || (text(g.id) && /^\d+$/.test(g.id) && numericId(Number(g.id)))) &&
    text(g.name) && (text(g.phone)||integer(g.phone)) && optional(g.isPrimary,v=>typeof v==='boolean');
  const historyRow = h => record(h) && numericId(h.id) && text(h.text) && text(h.emojis) &&
    text(h.timestamp) && list(h.symbols,symbol,2000);
  const phrase = p => record(p) && id(p.id) && text(p.text) && optional(p.category,text) &&
    optional(p.deletedAt,text) && optional(p.cloudSources,v=>list(v,record));
  const personal = p => record(p) && optional(p.phrases,v=>list(v,phrase)&&unique(v,r=>r.id)) &&
    optional(p.trash,v=>list(v,phrase)&&unique(v,r=>r.id)) && optional(p.categories,v=>list(v,text)) &&
    optional(p.favoriteSymbols,v=>list(v,id));
  const predictor = p => record(p) && optional(p.sequences,v=>list(v,r=>record(r)&&text(r.sequence)&&finite(r.timestamp)&&integer(r.hour)&&r.hour<24)) &&
    optional(p.frequency,counts) && optional(p.phraseUsage,counts) && optional(p.interactions,integer);
  const predictive = p => dict(p,r=>record(r)&&text(r.text)&&text(r.emoji)&&integer(r.count)&&
    optional(r.lastUsed,finite)&&optional(r.hours,v=>list(v,h=>integer(h)&&h<24))&&optional(r.contexts,counts));
  const context = p => dict(p,r=>record(r)&&text(r.text)&&optional(r.seq,text)&&
    optional(r.contextKey,text)&&optional(r.count,integer)&&optional(r.lastUsed,finite)&&optional(r.recordVersion,integer));
  const feedback = p => record(p)&&optional(p.like,integer)&&optional(p.dislike,integer)&&
    optional(p.votes,v=>dict(v,r=>record(r)&&typeof r.like==='boolean'&&optional(r.time,finite)&&optional(r.lastUsed,finite)));
  function validateConfiguration(d) {
    if (!record(d) || !list(d.symbolsData,symbol,2000) || !unique(d.symbolsData,s=>s.id) ||
      !optional(d.voiceRate,v=>finite(v)&&v>=0.6&&v<=1.5) ||
      !optional(d.voicePitch,v=>finite(v)&&v>=0.7&&v<=1.4) ||
      !optional(d.autoSpeak,v=>typeof v==='boolean') ||
      !optional(d.theme,v=>v===null||text(v))) throw new Error('Configuração ou cartões inválidos');
  }
  function validateData(d) {
    validateConfiguration(d);
    if (!list(d.guardians,guardian,50) || !unique(d.guardians,g=>Number(g.id))) throw new Error('Contatos inválidos');
    if (!optional(d.history,v=>list(v,historyRow,2000)&&unique(v,h=>h.id))) throw new Error('Histórico inválido');
    if (!optional(d.favoriteIds,v=>list(v,id))) throw new Error('Favoritos inválidos');
    for (const [key,validate] of Object.entries({symbolUsage:counts,phraseUsage:counts,aiFeedback:feedback,
      predictorData:predictor,predictivePhraseData:predictive,myCommunicationData:personal,contextBrainData:context,
      environmentContext:text})) {
      if (!optional(d[key],validate)) throw new Error('Campo inválido: '+key);
    }
    if (d.moduleData!==undefined) JornadaModuleData.validate(d.moduleData);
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
      else if(opts.configurationOnly)validateConfiguration(clean);
      else validateData(clean);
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
      if (!record(p) || (p.encrypted!==undefined && p.encrypted!==true)) throw new Error('Formato inválido');
      const protectedFile=p.encrypted===true;
      if(protectedFile){
        if(!window.BackupCrypto) throw new Error('Módulo de criptografia indisponível');
        const password=await requestPassword();
        if(password===null)return null;
        p=await BackupCrypto.decrypt(p,password);
        checkPayload(p);
      } else checkSize(file.size);
      if (!record(p) || !record(p.data)) throw new Error('Formato inválido');
      if (!['full','configuration','learning'].includes(p.type || 'full')) throw new Error('Tipo de backup inválido');
      if (p.backupVersion!==undefined && (!numericId(p.backupVersion) || p.backupVersion > BACKUP_VERSION)) throw new Error('Versão de backup não suportada');
      if (p.integrity!==undefined) {
        const copy={...p}; delete copy.integrity;
        if (await digest(JSON.stringify(copy)) !== p.integrity) throw new Error('Integridade inválida');
      }
      if(p.type==='learning'){
        if(!protectedFile || p.app!=='A Jornada de Bia' || !p.integrity)throw new Error('Aprendizado exige arquivo protegido');
        JornadaModuleData.validateLearning(p.data);
        return p;
      }
      if (p.type === 'configuration') {
        validateConfiguration(p.data);
        p.data=Object.fromEntries(Object.entries(p.data).filter(([key])=>CONFIG_KEYS.has(key)));
      } else { validateData(p.data); }
      p.data = minimizeGeneral(p.data);
      return p;
    },
    validateData
  };
})();
