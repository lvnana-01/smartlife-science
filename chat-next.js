// 智电生活 6.0 | 自由提问、混合检索、连续追问、可选安全服务端AI
const KB = window.SmartLifeKnowledge?.entries || [];
const CHAT_KEY='smartlife-chat-v6';
let chatHistory=[];
try{const saved=JSON.parse(sessionStorage.getItem(CHAT_KEY)||'[]');if(Array.isArray(saved))chatHistory=saved.slice(-24)}catch{}
let lastKB=null;
let configuredEndpoint='';
try{configuredEndpoint=localStorage.getItem('smartlife-ai-endpoint-v6')||'';}catch{}
let preferAI=false;
let isAnswering=false;
const SAFE_EMERGENCY=/(触电|有人.*被电|着火|起火|火灾|火势|浓烟|冒烟|失火|灭火)/;
const STOP=/^(什么|怎么|怎样|如何|为什么|能不能|可不可以|是否|好不好|麻烦|请问|我想知道|知道|一下|请|帮我|一个|这个|那个|怎么做|呢|吗|啊|的|是|要|会|有|没|不|了|在|给|和|与|以及|需要|应该|可以|请教|求助)$/;
const COMMON=new Set(['能不','怎样','什么','还是','我们','问题','怎么','可以','是不是','怎么回事','这个','那个','会不会','如何','一切','一个','有什么','用电','电器','设备','问题','为什么','使用','怎样做','帮助','知识','如何做','我的','你能','什么是']);
const normalize = v=>String(v||'').toLowerCase().normalize('NFKC').replace(/wi[ -]?fi/g,'wifi').replace(/bluetooth/g,'蓝牙').replace(/插线板|排插/g,'插排').replace(/摄氏度/g,'度').replace(/[\s\p{P}\p{S}]/gu,'');
const bigrams = s=>{const a=[];for(let i=0;i<s.length-1;i++){const g=s.slice(i,i+2);if(!COMMON.has(g)&&!STOP.test(g))a.push(g)}return [...new Set(a)]};
const WHAT_WORDS=['怎么','如何','怎样','什么','能否','怎么办','多少','区别','原因','为什么'];
// 安全优先：重大应急问题不能被一般"电池"或"设备"关键词覆盖。
function emergencyIntent(q){
 if(/(着火|起火|火灾|火势|失火|冒烟|灭火)/.test(q)&&/(电|插排|插座|充电|电池|手机|家用|火灾)/.test(q))return 'fire';
 // 日常摩擦静电不能误判为人体严重触电。
 if(/(冬天|门把手|脱衣服|头发|静电)/.test(q)&&!/(电源线|电线|电击伤|昏迷|电工|有人触电)/.test(q))return 'static';
 if(/触电|被电到|有人被电|电击伤/.test(q))return 'shock';
 if(/(wifi|路由器|无线网)/.test(q)&&/(信号|慢|卡|断|不好|弱|差|连接不上)/.test(q))return 'wifi_weak';
 if(/(蓝牙|耳机)/.test(q)&&/(断|连不上|卡顿|没声音|找不到|失败)/.test(q))return 'bt_disconnect';
 if(/(led|二极管)/.test(q)&&/(电阻|限流|串联|直接接)/.test(q))return 'led_circuit';
 if(/(烟感|烟雾报警器)/.test(q)&&/(一氧化碳|煤气|co|燃气)/.test(q))return 'smoke_co';
 if(/(山火|森林火灾|林火|森林火险)/.test(q))return 'forest';
 if(/(充电宝|电池)/.test(q)&&/(鼓包|变形|膨胀|破损)/.test(q))return 'battery_swell';
 if(/(充电头|充电器|适配器)/.test(q)&&/(发热|发烫|烫手|很热)/.test(q))return 'charger_heat';
 if(/(手机|智能手机|iphone|安卓手机|打游戏|边充电边玩)/.test(q)&&/(发热|发烫|烫手|发烧|很热|过热|温度高|温度过高)/.test(q))return 'phone_heat';
 return null;
}
function kbRank(question,limit=4){
 const q=normalize(question);if(!q)return [];
 const forced=emergencyIntent(q);if(forced){const e=KB.find(x=>x.id===forced);if(e)return [{item:e,score:1000,why:'安全优先'}]}
 const qg=new Set(bigrams(q));
 const ranked=KB.map(item=>{
   let score=0,hit=[];
   const targets=[item.title,...item.aliases];
   for(const [i,p] of targets.entries()){
     const alias=normalize(p);if(!alias)continue;
     if(q.includes(alias)){
       const boost=alias.length<4?Math.min(13,alias.length*4):Math.min(68,11+alias.length*7)+(i===0?16:0);
       score=Math.max(score,boost);hit.push(p);
     } else if(alias.includes(q)&&q.length>=3){score=Math.max(score,17+Math.min(q.length,7)*2)}
   }
   const keywords=[...targets,item.context||''].join('');
   const tokens=new Set(bigrams(normalize(keywords)));
   let both=0;for(const t of qg)if(tokens.has(t))both++;
   const ratio=qg.size?both/qg.size:0;
   score+=both*1.6+ratio*20;
   if(q===normalize(item.title))score+=65;
   if(lastKB&&item.id===lastKB.id&&q.length<12&&!hit.length)score+=9;
   return {item,score:Math.round(score*100)/100,hit};
 }).sort((a,b)=>b.score-a.score);
 return ranked.filter(x=>x.score>9).slice(0,limit)
}
function matchQuestion(q){const top=kbRank(q,1)[0];return top?.score>=18?{...top.item,rank:top.score}:null;}
function preciseAnswer(input){const q=normalize(input);
 const patt=/(\d+(?:\.\d+)?)\s*(?:w|瓦|瓦特)/i;
 const watt=String(input).match(patt);
 const hrs=String(input).match(/(?:每天|一天|每日|每晚|每次|开|运行|使用)?\s*(\d+(?:\.\d+)?)\s*(?:个?小时|h(?:ours?)?)/i);
 const days=String(input).match(/(?:持续|开|使用|总共)?\s*(\d+(?:\.\d+)?)\s*(?:天|日)/);
 const price=String(input).match(/(\d+(?:\.\d+)?)\s*元\s*(?:每|\/)?\s*(?:度|kwh)?/i);
 if(watt&&hrs&&/(用电|电费|耗电|多少度|几度|几块钱|多少钱|千瓦时|度电|节电|怎么算)/.test(q)){
  const w=Number(watt[1]),h=Number(hrs[1]),d=days?Number(days[1]):1;
  if(w>0&&w<100000&&h>0&&h<=24&&d>=1&&d<=365){const kwh=w*h*d/1000;let ans=`按恒定功率估算：${w} W × ${h} 小时/天 × ${d} 天 ÷1000 ≈ ${kwh.toFixed(3).replace(/0+$/,'').replace(/\.$/,'')} 度电。`;
    if(price&&Number(price[1])>=0&&Number(price[1])<=5)ans+=`\n若按 ${Number(price[1])} 元/度计算，电费约 ${(kwh*Number(price[1])).toFixed(2)} 元。`;
    else ans+='\n如果还想算电费，请告诉我当地每度电的价格（如“0.6元/度”），或打开节电实验室。';
    ans+='\n提示：这是简化估算，变频设备和待机功耗会随状态变化。';
    return {answer:ans,source:{title:'美国能源部｜家电耗电量估算',url:'https://www.energy.gov/energysaver/estimating-appliance-and-home-electronic-energy-use'},followups:['一度电是什么？','怎样减少待机耗电？'],mode:'计算示例'};
  }
 }
 return null;
}
function offlineAnswer(query){
 const direct=preciseAnswer(query);if(direct)return direct;
 const q=normalize(query), ranked=kbRank(query,4),best=ranked[0];
 if(best?.score>=18){lastKB=best.item;
  const evidence=(best.item.source?.url)?best.item.source:null;
  let answer=best.item.answer;
  let more=[];
  // 合并确实涉及两个不同概念的问题，不随机拼接无关内容。
  if(/和|与|以及|同时|区别/.test(q)&&ranked[1]&&ranked[1].score>=32&&ranked[1].item.category===best.item.category&&ranked[1].item.id!==best.item.id){
   const other=ranked[1].item;
   if(other.answer.length<340) answer+='\n\n补充「'+other.title+'」：'+other.answer;
   more=[other.title];
  }
  return {answer,source:evidence,followups:[...best.item.followups,...more].slice(0,3),mode:'知识库匹配',topic:best.item.title};
 }
 const isFollow=lastKB&&(q.length<=14)&&(/^(那|还有|这个|它|所以|然后|具体|那样|如果这样)/.test(q)||/^(为什么呢|具体怎么做|还有呢|能继续用吗|那怎么办)$/.test(q));
 if(isFollow){
  const topic=lastKB;
  return {answer:`你是在继续问「${topic.title}」吗？我先把最重要的要点补充给你：\n${topic.answer}\n\n如果你问的是不同情况，可以把电器类型、发生了什么和你想知道的细节一起写出来。我会再查找更贴近的问题。`,source:topic.source,followups:topic.followups,mode:'结合上下文'};
 }
 const hints=ranked.filter(x=>x.score>=16).map(x=>x.item.title).slice(0,3);
 return {answer:'我已经收到你的问题，但目前没有找到足够可靠的电子科普材料来直接回答，所以不会编造结论。\n\n你可以把问题说得更具体一点，比如写明是哪种电器、发生了什么现象，或者使用“为什么 / 怎么办 / 多少”描述你关心的内容。'+(hints.length?'\n\n你可能想了解：'+hints.join('、'):'\n\n我目前比较擅长家庭用电安全、充电宝、Wi-Fi、蓝牙、静电、节电计算与常见传感器。'),source:null,followups:['电器着火该怎么办？','Wi-Fi 信号差怎么处理？','一度电怎么计算？'],mode:'未找到可靠材料'};
}
let convo = chatHistory.slice(-18);
const msgBox=$('#chat-log');
function bubble(text,role,extra={}){
 const card=document.createElement('article');card.className=`bubble ${role==='user'?'user':'bot'} upgraded-bubble`;
 const speaker=document.createElement('span');speaker.className='speaker';speaker.textContent=role==='user'?'你':`小电团 · ${extra.mode||'知识顾问'}`;card.append(speaker);
 const content=document.createElement('div');content.className='bubble-text';content.textContent=String(text||'');card.append(content);
 if(extra.source?.url){const a=document.createElement('a');a.href=extra.source.url;a.target='_blank';a.rel='noopener noreferrer';a.className='answer-source';a.textContent=`资料来源：${extra.source.title||'核对参考网页'} ↗`;card.append(a)}
 if(Array.isArray(extra.followups)&&extra.followups.length&&role!=='user'){
   const div=document.createElement('div');div.className='followup-box';const t=document.createElement('small');t.textContent='你还可以追问';div.append(t);
   extra.followups.slice(0,3).forEach(label=>{const btn=document.createElement('button');btn.type='button';btn.className='followup-chip';btn.textContent=label;btn.addEventListener('click',()=>submitQuestion(label));div.append(btn)});card.append(div);
 }
 if(role!=='user'){
   const tools=document.createElement('div');tools.className='answer-actions';const copy=document.createElement('button');copy.type='button';copy.textContent='复制回答';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(text);toast('回答已复制')}catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();document.execCommand('copy');t.remove();toast('已尝试复制')}});tools.append(copy);card.append(tools);
 }
 msgBox.append(card);msgBox.scrollTop=msgBox.scrollHeight;return card;
}
function stateSave(){try{sessionStorage.setItem(CHAT_KEY,JSON.stringify(chatHistory.slice(-24)))}catch{}}
function chatBadge(){const live=preferAI&&isEndpointValid(configuredEndpoint);$('#chat-mode-pill').textContent=live?'✦ 云端AI增强模式':'✦ 本地知识库模式';$('#chat-mode-pill').classList.toggle('on',live);$('#ai-status').textContent=live?'已选择AI增强；若服务器不可用将明确显示并回退本地知识库':'无需配置、无需联网，支持自由提问和常见追问';$('#ai-connect-label').textContent=live?'正在使用云端AI增强':'当前使用本地知识库';}
function isEndpointValid(s){try{const x=new URL(s);return x.protocol==='https:'&&!!x.hostname}catch{return false}}
async function onlineAnswer(question){
 const endpoint=configuredEndpoint.replace(/\/$/,'');
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),20000);
 try{const response=await fetch(endpoint,{method:'POST',mode:'cors',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:question,history:convo.filter(h=>h.role==='user'||h.role==='assistant').slice(-8)}),signal:ctl.signal});
 if(!response.ok)throw new Error('AI服务器返回 '+response.status);
 const data=await response.json();if(typeof data.answer!=='string'||!data.answer.trim())throw new Error('AI服务器没有返回有效回答');
 return {answer:data.answer.slice(0,2800),mode:'云端AI回答',source:null,followups:[]};
 }finally{clearTimeout(timer)}
}
function typingCard(){const n=document.createElement('div');n.className='bubble bot typing-card';n.innerHTML='<span class="speaker">小电团</span><div class="typing-dots" aria-label="正在组织回答"><i></i><i></i><i></i></div>';msgBox.append(n);msgBox.scrollTop=msgBox.scrollHeight;return n;}
function ask(text){submitQuestion(text)}
async function submitQuestion(text){
 if(isAnswering){toast('正在回答上一条问题');return}
 const q=String(text||'').trim().slice(0,600);if(!q){toast('请先输入问题');$('#chat-input').focus();return}
 const input=$('#chat-input');input.value='';bubble(q,'user');isAnswering=true;$('#chat-send').disabled=true;$('#chat-send').textContent='思考中…';
 chatHistory.push({role:'user',content:q});stateSave();
 const pending=typingCard();let reply;
 try{
  if(preferAI&&isEndpointValid(configuredEndpoint)){
   try{reply=await onlineAnswer(q)}catch(err){const offline=offlineAnswer(q);reply={...offline,answer:`云端AI暂时无法连接（${err.message||'网络异常'}），已切换到本地知识库：\n\n${offline.answer}`,mode:'断网回退 · 本地资料'};}
  }else reply=offlineAnswer(q);
 }catch(err){reply={answer:'抱歉，这条问题处理失败了。请换一种说法再试；如果是紧急危险请直接联系专业救援。',mode:'处理异常'};console.error('chat request failed',err)}
 finally{pending.remove();}
 bubble(reply.answer,'assistant',reply);
 convo.push({role:'user',content:q},{role:'assistant',content:reply.answer});convo=convo.slice(-10);chatHistory.push({role:'assistant',content:reply.answer,mode:reply.mode,source:reply.source});stateSave();isAnswering=false;$('#chat-send').disabled=false;$('#chat-send').innerHTML='发送 <span>↗</span>';input.focus();
}
$('#chat-form').addEventListener('submit',e=>{e.preventDefault();submitQuestion($('#chat-input').value)});
$('#chat-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submitQuestion(e.currentTarget.value)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-ask]');if(b){navigate('chat');submitQuestion(b.dataset.ask)}});
$('#clear-chat').addEventListener('click',()=>{chatHistory=[];convo=[];lastKB=null;stateSave();msgBox.replaceChildren();bubble('你好，我是小电团。现在可以自由输入问题。我会从电子科普资料里找到相近知识，并给出带来源的解释。','assistant',{mode:'本地知识库'});toast('已清空当前对话')});
// 可选端点配置只存 Worker URL，绝不收集或存储 API Key。
$('#ai-endpoint').value=configuredEndpoint;
$('#ai-save').addEventListener('click',()=>{
 const u=$('#ai-endpoint').value.trim();if(u&&!isEndpointValid(u)){toast('AI接口必须使用完整HTTPS网址');return}
 configuredEndpoint=u;try{localStorage.setItem('smartlife-ai-endpoint-v6',u)}catch{}
 preferAI=!!u;chatBadge();toast(u?'已保存AI服务网址，尝试使用云端AI':'已关闭云端AI，使用本地知识库')
});
$('#ai-disable').addEventListener('click',()=>{preferAI=false;chatBadge();toast('已切换到本地离线模式')});
$('#ai-enable').addEventListener('click',()=>{if(!isEndpointValid(configuredEndpoint)){toast('请先填写和保存安全的AI服务网址');return}preferAI=true;chatBadge();toast('已启用云端AI增强模式')});
// 不要无限重复：历史消息只保存于当前设备会话（sessionStorage）。
if(chatHistory.length){msgBox.innerHTML='';chatHistory.slice(-20).forEach(h=>bubble(h.content,h.role==='user'?'user':'assistant',{mode:h.mode||'历史回答',source:h.source,followups:[]}));}
else{msgBox.innerHTML='';bubble('你好！我是小电团。你可以直接问我，例如：“插排可以接2000瓦电暖器吗？”“Wi-Fi隔墙后为什么会慢？”或者“充电宝鼓包还能用吗？”','assistant',{mode:'科普向导',followups:['电器着火该怎么办？','蓝牙和Wi-Fi有什么区别？','一度电怎么算？']});}
chatBadge();
window.SmartLifeChatDiagnostics={kbRank,offlineAnswer,matchQuestion,knowledgeSize:KB.length,version:'6.0'};
