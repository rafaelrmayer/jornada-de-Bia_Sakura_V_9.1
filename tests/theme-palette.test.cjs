const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../js/app.js'),'utf8');
function setup(saved, pilot=false){
  const attrs={};const writes=[];const storage=new Map();
  if(saved!=null)storage.set('theme',saved);
  const ctx=vm.createContext({StorageService:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>{writes.push([key,value]);storage.set(key,value);return true;}},document:{getElementById:()=>null,documentElement:{dataset:{releasePilot:String(pilot)},setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k]}},updateThemeMeta(){},updateToggleStates(){}});
  vm.runInContext(source.slice(source.indexOf("        const themeColors ="),source.indexOf('        function updateThemeMeta()')),ctx);
  return {ctx,attrs,writes};
}
for(const [saved,expected] of [['green','blue'],['dark-green','dark-blue']]){
  test('migra '+saved+' preservando modo claro/escuro',()=>{const s=setup(saved);s.ctx.loadTheme();assert.equal(s.attrs['data-theme'],expected);assert.deepEqual(s.writes,[['theme',expected]]);});
}
test('restaura azul e alterna escuro sem perder paleta',()=>{const s=setup('blue');s.ctx.loadTheme();assert.equal(s.attrs['data-theme'],'blue');s.ctx.toggleTheme();assert.equal(s.attrs['data-theme'],'dark-blue');s.ctx.toggleTheme();assert.equal(s.attrs['data-theme'],'blue');});
test('rosa continua sendo a paleta padrão',()=>{const s=setup('light');s.ctx.loadTheme();assert.equal(s.attrs['data-theme'],undefined);s.ctx.toggleTheme();assert.equal(s.attrs['data-theme'],'dark');});

test('instalação nova começa em rosa claro',()=>{const s=setup(null);s.ctx.loadTheme();assert.equal(s.attrs['data-theme'],undefined);assert.deepEqual(s.writes,[]);});
test('piloto redefine a preferência antiga uma vez e preserva escolhas futuras',()=>{const s=setup('dark-blue',true);s.ctx.loadTheme();assert.equal(s.attrs['data-theme'],undefined);assert.deepEqual(s.writes,[['theme','light'],['themeDefaultRevision','pink-light-20261217']]);s.ctx.setTheme('dark-blue');s.ctx.loadTheme();assert.equal(s.attrs['data-theme'],'dark-blue');});
