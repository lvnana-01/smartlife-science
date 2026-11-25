/** 智电生活 - 可选云端 AI 后端。部署到 Cloudflare Worker；OPENAI_API_KEY 仅保存在服务器 Secrets。 */
const LIMIT=600;
function json(data,status=200,origin=''){
 const headers={'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
 if(origin){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Methods']='POST,GET,OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type';}
 return new Response(JSON.stringify(data),{status,headers});
}
export default {
 async fetch(request,env){
  const u=new URL(request.url),origin=request.headers.get('Origin')||'';
  const allowed=String(env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);
  const permitted=origin&&allowed.includes(origin);
  if(origin&&!permitted)return json({error:'当前网站来源未获授权，请检查ALLOWED_ORIGINS'},403);
  if(request.method==='OPTIONS')return permitted?new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST,GET,OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'300','Vary':'Origin'}}):json({error:'Forbidden'},403);
  if(request.method==='GET'&&u.pathname==='/health')return json({ok:true,mode:'AI后端可用',configured:!!env.OPENAI_API_KEY},200,permitted?origin:'');
  if(request.method!=='POST'||u.pathname!=='/chat')return json({error:'未找到接口'},404,permitted?origin:'');
  if(!env.OPENAI_API_KEY)return json({error:'服务器尚未设置OPENAI_API_KEY'},503,permitted?origin:'');
  // 生产部署前应在 Cloudflare 为本接口设置请求频次限制，否则公开额度可能被滥用。
  try{
   if(env.AI_RATELIMIT){const ip=request.headers.get('CF-Connecting-IP')||'anonymous';const {success}=await env.AI_RATELIMIT.limit({key:ip});if(!success)return json({error:'请求过于频繁，请稍后重试'},429,permitted?origin:'');}
   if((Number(request.headers.get('content-length'))||0)>12000)return json({error:'请求过大'},413,permitted?origin:'');
   const data=await request.json();const q=typeof data.message==='string'?data.message.trim().slice(0,LIMIT):'';
   if(q.length<2)return json({error:'请输入至少两个字的问题'},400,permitted?origin:'');
   const history=Array.isArray(data.history)?data.history.slice(-8).filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string').map(m=>({role:m.role,content:m.content.slice(0,700)})):[];
   const instructions=`你是“小电团”，四川农业大学学生开发的居民电子科普应用中的中文电子科学助理。解释生活用电安全、充电宝、电子器件、无线通信、节电、传感器，语言温和清楚、句子简明。用户可以自由提问并追问。
安全守则：如出现正在发生的火灾、触电、浓烟或人身危险，先简短明确建议撤离、拨打中国大陆119/120；不要指导带电维修、高风险接线或无资质扑火。避免鼓励自行拆解市电器具。若信息不足，说明局限，不编造官方引用或具体标准。未经核实不宣称联网查找了资料。不要要求身份、电话、家庭地址或其他隐私。回答一般控制在200-400个中文字。`;
   const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),18000);
   let api;
   try{api=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Authorization':'Bearer '+env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:env.OPENAI_MODEL||'gpt-4.1-mini',instructions,input:[...history,{role:'user',content:q}],max_output_tokens:550,store:false}),signal:ctl.signal});}
   finally{clearTimeout(timer)}
   if(!api.ok){const status=api.status;console.log('AI provider failed',status);return json({error:'AI服务暂时不可用，请使用离线知识库'},502,permitted?origin:'');}
   const output=await api.json();
   const answer=(output.output||[]).flatMap(x=>x.type==='message'?(x.content||[]):[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n').trim();
   if(!answer)return json({error:'AI服务器没有返回可展示的回答'},502,permitted?origin:'');
   return json({answer:answer.slice(0,2800),mode:'online'},200,permitted?origin:'');
  }catch(err){console.log('AI backend error',String(err?.message||err));return json({error:'服务器请求失败，请稍后重试'},502,permitted?origin:'');}
 }
};
