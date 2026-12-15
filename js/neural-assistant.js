/* Rede neural MLP pequena, experimental, sem bibliotecas externas ou rede. */
(function(global){'use strict';
class JornadaNeuralAssistant {
 constructor(){this.ready=false;this.labels=[];this.weights=[];this.bias=[];this.output=[];this.outputBias=[];this.samples=0;}
 features(key,row={}){const parts=String(row.contextKey||key).split('|');const tokens=[...parts.slice(0,3).map((v,i)=>i+':'+v),...parts.slice(3).join('|').split(',').filter(Boolean).map(v=>'symbol:'+v)];const x=new Float64Array(32);for(const token of tokens){let h=2166136261;for(let i=0;i<token.length;i++)h=Math.imul(h^token.charCodeAt(i),16777619);x[(h>>>0)%32]+=1;}const norm=Math.hypot(...x)||1;return Array.from(x,v=>v/norm);}
 train(records){
 const now=Date.now();
 const ranked=Object.entries(records||{})
    .filter(([,r])=>typeof r?.text==='string'&&r.text.trim())
    .map(([k,r])=>[k,r,global.BiaLearning.rank(r.count,r.lastUsed,now)])
    .sort((a,b)=>b[2]-a[2]);
 // Reserva um exemplo por classe relevante antes de completar o orçamento de treino.
 const labels=new Set(), first=[], rest=[];
 for(const row of ranked){
    const label=row[1].text.trim();
    if(labels.has(label))rest.push(row);
    else if(labels.size<32){labels.add(label);first.push(row);}
 }
 const rows=first.concat(rest).slice(0,400);
 this.labels=[...labels];
 this.samples=rows.length;this.ready=false;if(rows.length<8||this.labels.length<2)return {ready:false,samples:rows.length,classes:this.labels.length};
 const rand=(i,j)=>Math.sin((i+1)*73.13+(j+1)*19.71)*.06;this.weights=Array.from({length:12},(_,i)=>Array.from({length:32},(_,j)=>rand(i,j)));this.bias=Array(12).fill(0);this.output=this.labels.map((_,i)=>Array.from({length:12},(_,j)=>rand(i+20,j)));this.outputBias=Array(this.labels.length).fill(0);
 const examples=rows.filter(([,r])=>this.labels.includes(r.text.trim())).map(([k,r])=>({x:this.features(k,r),y:this.labels.indexOf(r.text.trim()),weight:Math.min(4,Math.max(1,Number(r.count)||1))}));
 for(let epoch=0;epoch<85;epoch++){const rate=.08*(1-epoch/110);for(const ex of examples){const hidden=this.weights.map((w,i)=>Math.tanh(this.bias[i]+w.reduce((s,v,j)=>s+v*ex.x[j],0)));const logits=this.output.map((w,i)=>this.outputBias[i]+w.reduce((s,v,j)=>s+v*hidden[j],0));const mx=Math.max(...logits),probs=logits.map(v=>Math.exp(v-mx)),sum=probs.reduce((a,b)=>a+b,0);const delta=probs.map((v,i)=>(v/sum-(i===ex.y?1:0))*Math.min(2,ex.weight));const dh=hidden.map((h,j)=>(1-h*h)*delta.reduce((s,d,i)=>s+d*this.output[i][j],0));for(let i=0;i<this.labels.length;i++){for(let j=0;j<12;j++)this.output[i][j]-=rate*delta[i]*hidden[j];this.outputBias[i]-=rate*delta[i];}for(let j=0;j<12;j++){for(let k=0;k<32;k++)this.weights[j][k]-=rate*dh[j]*ex.x[k];this.bias[j]-=rate*dh[j];}}}
 this.ready=true;return {ready:true,samples:rows.length,classes:this.labels.length};}
 predict(key){if(!this.ready)return null;const x=this.features(key),h=this.weights.map((w,i)=>Math.tanh(this.bias[i]+w.reduce((s,v,j)=>s+v*x[j],0))),z=this.output.map((w,i)=>this.outputBias[i]+w.reduce((s,v,j)=>s+v*h[j],0)),mx=Math.max(...z),e=z.map(v=>Math.exp(v-mx)),sum=e.reduce((a,b)=>a+b,0),rank=e.map((v,i)=>({text:this.labels[i],confidence:v/sum})).sort((a,b)=>b.confidence-a.confidence);return {...rank[0],margin:rank[0].confidence-(rank[1]?.confidence||0)};}
}
global.JornadaNeuralAssistant=JornadaNeuralAssistant;
})(window);
