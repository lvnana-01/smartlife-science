/* 智电生活 8.1 — 原创中文居民电子知识社会科普。纯前端离线规则系统，不向外传输聊天/活动数据。 */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const KEY='smarthome-public-science-v5';
const startState={scenes:[],points:0,check:{},quiz:{pre:null,post:null},big:false,labUsed:false,sceneLearned:{},academyLearned:[],academyLatest:null};
let state={...startState};try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');if(saved&&typeof saved==='object')state={...startState,...saved,scenes:Array.isArray(saved.scenes)?saved.scenes:[],check:saved.check||{},quiz:saved.quiz||{pre:null,post:null},sceneLearned:saved.sceneLearned||{},academyLearned:Array.isArray(saved.academyLearned)?saved.academyLearned:[],academyLatest:saved.academyLatest||null};}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){console.warn('本机存储不可用，当前学习过程不会永久保存。',e);}}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),3200);}
function navigate(page){const target=$('#page-'+page);if(!target)return;$('#toast')?.classList.remove('show');$$('.page').forEach(p=>p.classList.toggle('active',p===target));$$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));document.title=`${{home:'智电生活',map:'场景探险',check:'家庭安全自查',chat:'小电团问答',lab:'节电实验室',learn:'科普知识馆',progress:'学习记录',share:'二维码与安装',emergency:'用电安全应急'}[page]||'智电生活'} · 智电生活`;try{history.replaceState(null,'','#'+page)}catch{}window.scrollTo({top:0,behavior:'instant'});if(page==='progress')renderProgress();}
document.addEventListener('click',e=>{const btn=e.target.closest('[data-page]');if(btn){navigate(btn.dataset.page)}});
const initial=(location.hash||'').replace('#','');navigate($('#page-'+initial)?initial:'home');
function bigToggle(){state.big=!state.big;save();applyBig();toast(state.big?'已开启长辈大字模式':'已切回标准文字大小')}
function applyBig(){document.body.classList.toggle('large-text',state.big);$('#bigtext-side').setAttribute('aria-pressed',String(state.big));$('#bigtext-top').setAttribute('aria-pressed',String(state.big));}
$('#bigtext-side').addEventListener('click',bigToggle);$('#bigtext-top').addEventListener('click',bigToggle);applyBig();
function openModal(html){$('#modal-body').innerHTML=html;$('#modal').hidden=false;document.body.style.overflow='hidden';$('.modal-x').focus();}
function closeModal(){$('#modal').hidden=true;document.body.style.overflow='';$('#modal-body').innerHTML='';}
document.addEventListener('click',e=>{if(e.target.closest('[data-modal-close]'))closeModal();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden)closeModal()});
// 科普场景：独立四类、每类3题。
const SCENES=[
{id:'living',name:'温暖客厅',label:'01 / 居家用电',desc:'插线板、总功率与异常发热',icons:['🛋️','🔌','🪴'],questions:[
['客厅插线板接了多个电器，最先该检查什么？',['总功率与插线板、线路额定能力','插线板外观颜色','插头是不是都朝向同一侧'],0,'额定负载与实际功率必须匹配，不能集中使用超出能力的设备。'],
['插座明显发烫、出现焦味，应当？',['用湿毛巾降温','在确保安全前提下停用，联系专业人员检查','继续用几天再说'],1,'异常发热、焦味或变形需要立即警惕，不要继续通电使用。'],
['多个插排串联使用是否推荐？',['推荐，插孔越多越好','任何情况下都没问题','不推荐，可能增加过载及接触不良风险'],2,'按电器和线路说明正确使用，避免插排多级串联。']]},
{id:'kitchen',name:'安心厨房',label:'02 / 厨房安全',desc:'潮湿环境、电热设备与断电',icons:['🍵','🫖','🍋'],questions:[
['电热水壶如何连接电源更安全？',['接入符合额定能力的合规插座','放进水池边的插排','和多台大功率设备挤在插排上'],0,'按产品说明选择合适插座，避免过载和潮湿。'],
['清洁电器前应该优先做什么？',['湿手直接擦拭','按说明安全断电','用水冲洗插孔'],1,'按照设备使用说明安全断电和清洁，注意防水。'],
['厨房水槽旁的电源位置应当？',['随意放置插排','把水滴擦到插孔里','采用符合规范的安装位置和防护，保持干燥'],2,'潮湿环境的用电设施应由专业人员按规范安装和检查。']]},
{id:'wireless',name:'邻里活动室',label:'03 / 无线科技',desc:'Wi-Fi、蓝牙与无线电波',icons:['📶','🎧','💬'],questions:[
['蓝牙耳机常用什么方式与手机通信？',['2.4GHz附近的短距离无线电通信','可见光激光一直照射','必须插入网线'],0,'蓝牙使用2.4GHz ISM频段的无线电技术。'],
['Wi-Fi 信号较弱时，更合理的方法是？',['给路由器套金属盒','减少遮挡并合理调整路由器位置','把路由器放进铁柜'],1,'墙体、金属和距离等因素可能影响信号传播。'],
['Wi-Fi 5GHz 等于 5G 手机网络吗？',['完全相同','都只能连接有线设备','不是，它们是不同的通信概念'],2,'5GHz是常见Wi-Fi频段；5G指第五代移动通信技术。']]},
{id:'charging',name:'便民充电站',label:'04 / 电池知识',desc:'充电宝、锂电池与散热',icons:['🔋','🔌','💡'],questions:[
['充电宝鼓包、冒烟或异常发热，应当？',['停止使用，远离危险并寻求专业协助','继续充满电','自行剪开查看'],0,'这些可能是严重故障征兆，切勿继续充电或拆解。'],
['给手机充电时，哪种习惯更妥当？',['放在厚被子下面','使用匹配的合规充电器并留意散热','放在潮湿的水槽旁'],1,'遵守产品使用说明，避免可燃物覆盖充电设备。'],
['外皮破损的电源线应该？',['缠一下长期继续用','放在地毯下面使用','停用并按规范维修或更换'],2,'破损线材会增加触电、短路和火灾风险。']]}];
// 情景探险：先分步学习三张知识卡，随后解锁三道巩固题。
const SCENE_LESSONS={
 living:[
  {icon:'🔌',title:'先看额定功率，再使用插排',text:'每个插排、插座和供电线路都有允许负载。多个设备同时运行时，应留意设备功率与产品标注的额定值，不要只数插孔数量。',example:'生活例子：电暖器、电热水壶等功率可能较大，不能因为插孔够用就集中接入同一个排插。',memory:'记住：插孔多 ≠ 可以无限连接电器。'},
  {icon:'🌡️',title:'烫手、焦味、变色都是警示',text:'插头或插座出现异常发热、烧焦气味、变形、火花等情况时应警惕故障。只有确保安全时才停止使用并断电，交由专业人员检查。',example:'生活例子：充电时发现插头明显变色或有焦味，不要等到第二天再处理。',memory:'记住：出现异常，别继续带故障使用。'},
  {icon:'🧩',title:'多个插排不要串着用',text:'插排多级串联可能使供电负载和接触情况更难判断，增加过载及接触不良的风险；应合理规划用电位置，使用符合要求的固定插座。',example:'生活例子：电视柜后面接了两个连在一起的插排，应请管理人员或电工评估和调整。',memory:'记住：不要用“插排接插排”来解决长期用电需求。'}
 ],
 kitchen:[
  {icon:'🍵',title:'电热水壶需要匹配的插座',text:'选择额定能力相符的合格插座，并按照设备说明使用。避免将多台高功率电热设备挤在同一个插排上。',example:'生活例子：烧水壶和电磁炉同时开启前，不能仅依据插孔数判断安全性。',memory:'记住：高功率设备先看说明和插座额定值。'},
  {icon:'🧽',title:'清洁前先安全断电',text:'使用电器前应让双手干燥；清洁电器前按产品说明关闭电源、拔下插头，避免水进入带电结构。维修由专业人员操作。',example:'生活例子：清洗料理机前先断电，不能拿着通电设备在水龙头下冲洗。',memory:'记住：水和带电部件必须保持安全隔离。'},
  {icon:'💧',title:'潮湿区域的电路要专业防护',text:'厨房和水槽附近的插座位置、防水防溅与漏电保护都需要按照规范设计和维护；不随意把插排放到容易被水溅到的地方。',example:'生活例子：水槽边的排插有水渍，应停止使用，并请专业人员检查布置。',memory:'记住：潮湿环境，不自行改线和接线。'}
 ],
 wireless:[
  {icon:'🎧',title:'蓝牙：近距离无线连接',text:'蓝牙一般在2.4 GHz ISM频段进行短距离无线通信，可连接耳机、手表、键盘等设备。使用体验受距离、障碍和干扰影响。',example:'生活例子：蓝牙耳机经常断连时，可先检查距离、配对状态与附近干扰。',memory:'记住：蓝牙不用“看得见的线”，而是用无线电信号。'},
  {icon:'📶',title:'Wi-Fi 信号会被遮挡',text:'墙体、金属家具、路由器位置、频段和附近无线设备都会影响无线网络。优化路由器位置通常比单纯换一个更大的天线更实际。',example:'生活例子：客厅路由器藏进金属柜，卧室信号可能较弱。',memory:'记住：距离和遮挡会影响无线连接。'},
  {icon:'🌐',title:'5 GHz Wi-Fi 不等于 5G 手机网',text:'5 GHz 是常见的Wi-Fi无线频段之一；5G指第五代蜂窝移动通信技术。二者是不同的概念，不应混为一谈。',example:'生活例子：路由器显示“5G”Wi-Fi名称，不代表你在使用手机运营商5G流量。',memory:'记住：数字相似，不代表技术相同。'}
 ],
 charging:[
  {icon:'🔋',title:'鼓包的充电宝不能继续使用',text:'电池鼓包、变形、破损、异常发热或冒烟都是危险信号。应停止使用及充电，远离可燃物，按当地要求交由正规回收或专业人员处理，不拆解挤压。',example:'生活例子：移动电源外壳已经被顶起，即使还可以充电也不能继续使用。',memory:'记住：鼓包不是“老化正常”，必须停用。'},
  {icon:'🌬️',title:'充电时不要捂住设备',text:'遵循厂商充电说明，使用匹配的合规充电器，保持设备散热，避免被褥、枕头覆盖。手机轻微变暖可能正常，持续高温或警告提示需要处理。',example:'生活例子：边充电边进行大型游戏，手机持续很热时应暂停高负载应用并检查散热。',memory:'记住：充电需要散热空间。'},
  {icon:'🧯',title:'损坏的充电线和插头要停用',text:'电源线绝缘皮破损、插头松动、触点变色或有焦味时，应停止使用。不要依靠胶布简单缠绕后继续长期使用。',example:'生活例子：充电线已经露出内部导线，正确做法是更换合规线材。',memory:'记住：破损线材应停用或规范更换。'}
 ]
};
const SCENE_SOURCES={living:['国家消防救援局｜插线板使用注意事项','https://www.119.gov.cn/kp/hzyf/jt/2022/33833.shtml'],kitchen:['国家消防救援局｜电气火灾隐患排查','https://www.119.gov.cn/kp/hzyf/dxzht/2022/18776.shtml'],wireless:['Bluetooth SIG｜蓝牙技术介绍','https://www.bluetooth.com/learn-about-bluetooth/tech-overview/'],charging:['国家消防救援局｜充电宝安全自查','https://www.119.gov.cn/kp/hzyf/jt/2024/46530.shtml']};
let sceneState=null;
function renderScenes(){const count=state.scenes.length;$('#nav-scene-count').textContent=count+'/4';$('#home-mission').textContent=count;$('#map-progress').textContent=count+'/4';$('#home-track').style.width=$('#map-track').style.width=(count/4*100)+'%';$('#home-point').innerHTML=state.points+'<span>点</span>';$('#scene-grid').innerHTML=SCENES.map(s=>`<button class="scene-card" data-scene="${s.id}"><span class="scene-visual"><span class="scene-label">${s.label}</span>${state.scenes.includes(s.id)?'<span class="scene-done">✓ 已完成</span>':''}<span class="scene-spark">✧</span><span class="scene-building"><i>${s.icons[0]}</i><i>${s.icons[1]}</i><i>${s.icons[2]}</i></span></span><span class="scene-body"><span><b>${s.name}</b><span>${s.desc}</span><small class="scene-cta">${state.sceneLearned[s.id]?'✓ 已学过 · 可再学习':'先学习 3 节 · 再答题'}</small></span><span class="scene-arrow">↗</span></span></button>`).join('');}
function startScene(id){const s=SCENES.find(x=>x.id===id);if(!s)return;sceneState={s,stage:'learn',lesson:0,index:0,correct:0,selected:null,checked:false,mistakes:[]};renderSceneLesson();}
function renderSceneLesson(){const {s,lesson}=sceneState,l=SCENE_LESSONS[s.id][lesson];const source=SCENE_SOURCES[s.id];openModal(`<div class="journey-bar"><span class="journey-pill active">① 先学习</span><span class="journey-line"></span><span class="journey-pill">② 再答题</span><span class="journey-line"></span><span class="journey-pill">③ 领奖励</span></div><div class="learning-topline">${esc(s.label)} <span>知识卡 ${lesson+1} / 3</span></div><div class="lesson-progress-track"><i style="width:${(lesson+1)/3*100}%"></i></div><div class="learning-card"><div class="lesson-icon">${l.icon}</div><div class="learning-number">生活电子 · 基础课 ${String(lesson+1).padStart(2,'0')}</div><h2>${esc(l.title)}</h2><p class="lesson-body">${esc(l.text)}</p><div class="lesson-example"><strong>📌 生活中的例子</strong><p>${esc(l.example)}</p></div><div class="lesson-memory"><span>✦ 一句话记住</span><strong>${esc(l.memory)}</strong></div></div><div class="lesson-source">资料参考：<a href="${esc(source[1])}" target="_blank" rel="noopener noreferrer">${esc(source[0])} ↗</a></div><div class="modal-tools"><button class="btn secondary" id="lesson-back" ${lesson===0?'disabled':''}>← 上一节</button><button class="btn primary" id="lesson-forward">${lesson===2?'我学完了 · 开始测验 ↗':'我已读懂 · 下一节 →'}</button></div>`);
const back=$('#lesson-back');if(back)back.addEventListener('click',()=>{if(sceneState.lesson>0){sceneState.lesson--;renderSceneLesson();}});
$('#lesson-forward').addEventListener('click',()=>{if(sceneState.lesson<2){sceneState.lesson++;renderSceneLesson();return}state.sceneLearned[s.id]=true;save();sceneState.stage='quiz';renderScenes();renderSceneStep();});}
function renderSceneStep(){const {s,index,selected,checked}=sceneState,q=s.questions[index];openModal(`<div class="journey-bar"><span class="journey-pill done">✓ 已学完</span><span class="journey-line"></span><span class="journey-pill active">② 答题巩固</span><span class="journey-line"></span><span class="journey-pill">③ 领奖励</span></div><div class="learning-topline">${s.label}<span>第 ${index+1} / ${s.questions.length} 题 · 已学完3节知识</span></div><div class="lesson-progress-track"><i style="width:${(index+1)/s.questions.length*100}%"></i></div><h2 class="scene-quiz-title">${s.name} · 生活小测验</h2><div class="modal-question">${esc(q[0])}</div><div class="modal-options">${q[1].map((o,i)=>`<button data-pick="${i}" class="${checked&&i===q[2]?'correct':''} ${checked&&i===selected&&i!==q[2]?'wrong':''} ${!checked&&i===selected?'selected':''}" ${checked?'disabled':''}>${'ABC'[i]} · ${esc(o)}</button>`).join('')}</div>${checked?`<div class="modal-feedback"><b>${selected===q[2]?'✨ 答对了！':'✦ 这题记住了'}</b><br>${esc(q[3])}</div>`:''}<div class="modal-tools"><button class="btn secondary" id="scene-review">返回知识卡</button><button class="btn primary" id="scene-next">${checked?(index===s.questions.length-1?'查看学习成果 ↗':'下一道题 →'):'确认答案 ↗'}</button></div>`);
$$('[data-pick]',$('#modal-body')).forEach(b=>b.addEventListener('click',()=>{sceneState.selected=Number(b.dataset.pick);renderSceneStep()}));
$('#scene-review').addEventListener('click',()=>{sceneState.stage='learn';sceneState.lesson=0;renderSceneLesson()});
$('#scene-next').addEventListener('click',()=>{if(!sceneState.checked){if(sceneState.selected===null){toast('请先选择一个答案');return}sceneState.checked=true;if(sceneState.selected===q[2])sceneState.correct++;else sceneState.mistakes.push({question:q[0],answer:q[1][q[2]],why:q[3]});renderSceneStep();return}if(sceneState.index<s.questions.length-1){sceneState.index++;sceneState.selected=null;sceneState.checked=false;renderSceneStep();return}showSceneResult();});}
function showSceneResult(){const {s,correct,mistakes}=sceneState;const passed=correct>=2,added=passed&&!state.scenes.includes(s.id);if(added){state.scenes.push(s.id);state.points+=30;save()}renderScenes();openModal(`<div class="scene-result"><div class="result-medal">${passed?'🏅':'📖'}</div><span class="eyebrow">学习成果 · ${esc(s.name)}</span><h2>${passed?'恭喜，完成主题学习！':'再复习一次就能通关'}</h2><div class="result-score">${correct}<small> / 3题</small></div><p>${passed?(added?'3节知识卡已学习，答对至少2题，解锁场景徽章并获得30点积分。':'你已经获得这一徽章，这次是复习练习。'):'知识卡已经学完，但本次还没答对2题。建议回到卡片复习后再挑战。'}</p>${mistakes.length?`<div class="review-list"><b>错题回顾</b>${mistakes.map(x=>`<div><strong>${esc(x.question)}</strong><br><span>正确答案：${esc(x.answer)}</span><br><small>${esc(x.why)}</small></div>`).join('')}</div>`:'<div class="lesson-memory">✦ 你已掌握本主题所有测验知识点，继续保持！</div>'}<div class="modal-tools"><button class="btn secondary" id="scene-retry">${passed?'重新学习':'返回知识卡复习'}</button><button class="btn primary" id="scene-done">返回社区地图 ↗</button></div></div>`);$('#scene-retry').addEventListener('click',()=>startScene(s.id));$('#scene-done').addEventListener('click',()=>{closeModal();navigate('map');});}
document.addEventListener('click',e=>{const b=e.target.closest('[data-scene]');if(b)startScene(b.dataset.scene);});
// 安全自查：不等同于电气检测。
const QUESTIONS=[
['家中插线板没有多级串联使用。','避免插线板串联，查看额定功率与负载。'],
['不会将大功率电热设备集中插入同一个插线板。','大功率设备应按额定能力与说明使用合适插座。'],
['遇到发热、焦味或变形的插头会立即停用。','异常发热、焦味需停用，并联系专业人员检查。'],
['不会在充电器、充电宝上覆盖枕头、被褥等可燃物。','充电时保持通风散热，远离可燃物。'],
['不用湿手碰触插头、开关和电器带电部分。','操作前保持手部干燥，谨防触电。'],
['破损、松动或明显老化的电源线会停止使用。','损坏线材应规范维修或更换，不可继续带电使用。'],
['清洁、维修电器前会根据说明安全断电。','应遵循设备使用说明，维修由专业人员完成。'],
['家人知道发生火灾时如何撤离，并知道火警电话。','遇火情优先撤离，在中国大陆可拨打119求助。']
];
function renderCheck(){const values=state.check;const answered=Object.keys(values).filter(k=>['yes','no','unknown'].includes(values[k])).length;$('#check-count').textContent=`已答 ${answered}/8`;$('#check-track').style.width=answered/8*100+'%';$('#check-questions').innerHTML=QUESTIONS.map(([q],i)=>`<div class="check-item"><div><span class="check-num">${String(i+1).padStart(2,'0')}.</span><strong>${q}</strong></div><div class="check-choices">${[['yes','符合'],['no','需要改进'],['unknown','不确定']].map(([v,t])=>`<button data-check="${i}" data-val="${v}" class="${values[i]===v?'selected':''}" aria-pressed="${values[i]===v}">${t}</button>`).join('')}</div></div>`).join('');}
$('#check-questions').addEventListener('click',e=>{const b=e.target.closest('[data-check]');if(!b)return;state.check[Number(b.dataset.check)]=b.dataset.val;save();renderCheck()});
$('#check-submit').addEventListener('click',()=>{const entries=Object.keys(state.check).filter(k=>['yes','no','unknown'].includes(state.check[k]));if(entries.length<8){toast('请先完成8道安全习惯自查');return}const risks=QUESTIONS.map((q,i)=>({q,i,val:state.check[i]})).filter(x=>x.val!=='yes');const good=8-risks.length;$('#check-result').hidden=false;$('#check-result').innerHTML=`<span class="eyebrow">你的家庭安全习惯报告</span><h3>已完成8项自查：${good}项符合，${risks.length}项需要确认或改善</h3><p style="font-size:12px">这只是自报行为习惯提示，不是实际设备安全评级；“符合”也不能证明线路没有隐患。</p>${risks.length?`<ol>${risks.map(x=>`<li><strong>${esc(x.q[0])}</strong><br>${esc(x.q[1])}</li>`).join('')}</ol>`:'<p>本次填写的习惯均为“符合”。继续保持，并定期检查设备有无异常。</p>'}<button class="btn primary" id="download-check">下载个人自查清单 TXT</button>`;$('#download-check').addEventListener('click',()=>{const txt=['智电生活｜家庭安全习惯自查（自报记录，非专业电气检测）','完成日期：'+new Date().toLocaleDateString('zh-CN'),...QUESTIONS.map(([q,tip],i)=>`${i+1}. ${q}：${{yes:'符合',no:'需要改进',unknown:'不确定'}[state.check[i]]}\n建议：${tip}`),'本报告仅供科普学习；实际电气隐患请由专业人员检查。'].join('\n');download(new Blob(['\ufeff'+txt],{type:'text/plain;charset=utf-8'}),'家庭安全自查清单.txt');});state.points=Math.max(state.points,10+state.scenes.length*30);save();renderProgress();$('#check-result').scrollIntoView({block:'start',behavior:'smooth'});});
// 应急决策卡：高优先级安全内容。
const EMERG={fire:[['先保护自己','若已有浓烟、火焰或危险迅速蔓延，立即远离危险区域，不要为拿物品或拍摄而停留。'],['能确保安全才切断电源','只有在不接触危险部位且路径安全时，才切断电源；无法安全操作时不要冒险。'],['切勿直接泼水','仍带电的电气设备不能直接用水或普通泡沫扑救，避免触电。'],['撤离并求助','火势无法安全控制，立即撤离并在中国大陆拨打119；不要返回火场。']],shock:[['不要徒手接触','若有人疑似触电，先避免自己接触带电者或带电器具。'],['安全断电','在确保安全且无需靠近危险带电部件的前提下切断电源。'],['立即呼叫急救','中国大陆可拨打120；如有火情同时拨打119。'],['接受现场指导','遵循急救调度员指导，受过训练者可以按其指导实施急救。']],smell:[['立即停止使用','发现插座变形、焦味、火花或异常发热，应立即停止使用。'],['安全切断电源','在能够安全操作的情况下断电，不要触碰明显损坏或带电部件。'],['勿自行拆修','不要继续反复通电测试，更不要带电拆修。'],['联系专业人员','请有资质的电工或管理人员检查；出现火情按火警流程处理。']]};
function renderEmergency(key){$$('[data-emerg]').forEach(b=>b.classList.toggle('selected',b.dataset.emerg===key));$('#emerg-steps').innerHTML=EMERG[key].map(([h,p],i)=>`<article class="step"><span>${String(i+1).padStart(2,'0')}.</span><h3>${h}</h3><p>${p}</p></article>`).join('');}$$('[data-emerg]').forEach(b=>b.addEventListener('click',()=>renderEmergency(b.dataset.emerg)));
// 离线知识顾问：明确识别能力边界；防止“电器着火”漏匹配。
const FIRE='遇到电器起火或冒烟：①人员安全第一，有浓烟或火势扩散应立即撤离；②只有在确保安全时才切断电源；③不要直接向仍带电的电器泼水；④火势不能安全控制时立即撤离，在中国大陆拨打119。不要冒险自行扑救。';
const CONTACT='如果有人疑似触电：不要徒手拉拽仍可能带电的人；确保自身安全，在能安全操作时切断电源，并立即呼叫急救（中国大陆120）。遵循专业急救指导。';
const ARTICLES=[
{title:'插排不是越多越好',tag:'家庭安全',icon:'🔌',summary:'看懂插排额定功率、串联风险与异常发热。',paras:['多个用电设备同时工作时，要考虑总功率与插座、插排及线路的额定能力。','插排串联使用可能带来过载和接触不良风险，不推荐这样连接。','发现插头松动、明显发热、焦味、熔融变形，应立即停用并请专业人员处理。'],ref:'https://www.mem.gov.cn/kp/sgzn/201904/t20190401_366274.shtml'},
{title:'充电宝，什么时候必须停用？',tag:'电池知识',icon:'🔋',summary:'鼓包、异味、异常发热不应忽视。',paras:['使用匹配的合规充电器，按照产品说明充电。','锂电池鼓包、冒烟、损坏或异常过热时，不得继续充电、刺破或自行拆解。','按所在地的电池回收与安全处理规范处理损坏电池。'],ref:'https://www.119.gov.cn/kp/zjts/hz/2022/1062.shtml'},
{title:'Wi-Fi 2.4GHz 和 5GHz 怎么选？',tag:'无线科技',icon:'📶',summary:'看懂频段、距离、障碍物和使用环境。',paras:['2.4GHz Wi-Fi在穿墙与覆盖方面通常相对有利，但容易受到同频设备干扰。','5GHz Wi-Fi在距离与环境合适时可能提供更高的数据传输速率。','5GHz Wi-Fi不等于第五代蜂窝移动通信（5G）。'],ref:'https://www.wi-fi.org/discover-wi-fi'},
{title:'原来 1 度电就是 1 kWh',tag:'绿色生活',icon:'🌿',summary:'用功率与时间理解家电耗电。',paras:['1千瓦时（kWh）俗称一度电，即1千瓦功率运行1小时消耗的能量。','假设一台10瓦设备恒功率运行100小时，估算电量=10×100÷1000=1度。','实际功率可能变化，精确测量需要电表或合规功率测量工具。'],ref:'https://www.energy.gov/energysaver/estimating-appliance-and-home-electronic-energy-use'}
];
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

// 科普知识馆
function renderLearn(){$('#learn-cards').innerHTML=ARTICLES.map((a,i)=>`<button class="learn-card" data-article="${i}"><span class="learn-cover"><strong>${esc(a.title)}</strong><span>${a.icon}</span></span><span class="learn-info"><span>${esc(a.tag)} / 阅读约2分钟</span><p>${esc(a.summary)}</p><b>打开知识卡片 ↗</b></span></button>`).join('');}
$('#learn-cards').addEventListener('click',e=>{const b=e.target.closest('[data-article]');if(!b)return;const a=ARTICLES[Number(b.dataset.article)];openModal(`<span class="eyebrow">${esc(a.tag)} / 科学知识卡</span><h2>${esc(a.title)}</h2><p>${esc(a.summary)}</p>${a.paras.map((p,i)=>`<h3>0${i+1}. 你需要知道</h3><p>${esc(p)}</p>`).join('')}<p><a href="${a.ref}" target="_blank" rel="noopener noreferrer">阅读权威参考资料 ↗</a></p><button class="btn primary" data-modal-close>学习完成 ↗</button>`);});
const resourceConfig={book1:'',book2:'',video:''};const resTitles=[['book1','📕 第一册：家庭安全用电指南'],['book2','📗 第二册：智慧生活电子科技'],['video','🎬 原创生活电子科普视频']];$('#team-resources').innerHTML=resTitles.map(([k,t])=>resourceConfig[k]?`<a href="${esc(resourceConfig[k])}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`:`<a href="#" aria-disabled="true" data-pending="${k}">${esc(t)} · 待接入</a>`).join('');$('#team-resources').addEventListener('click',e=>{const a=e.target.closest('[data-pending]');if(a){e.preventDefault();toast('团队作品还未接入，请完成后在app.js的resourceConfig填入真实网址。')}});
// 真实节电估算，不冒充实测
function computeLab(){let watt=Math.min(3000,Math.max(1,Number($('#lab-watt').value)||1)),hours=Math.min(24,Math.max(0,Number($('#lab-hours').value)||0)),days=Math.min(365,Math.max(1,Number($('#lab-days').value)||1)),price=Math.min(10,Math.max(0,Number($('#lab-price').value)||0));const kwh=watt*hours*days/1000;const money=kwh*price;$('#lab-watt-view').textContent=watt;$('#lab-kwh').textContent=kwh.toFixed(2);$('#lab-cost').textContent='¥'+money.toFixed(2);$('#lab-save').textContent='可省 ¥'+(money*.2).toFixed(2);$('#lab-bar-current').style.width='100%';$('#lab-bar-less').style.width='80%';}
$$('[data-preset]').forEach(b=>b.addEventListener('click',()=>{$$('[data-preset]').forEach(x=>x.classList.toggle('selected',x===b));if(b.dataset.preset!=='custom')$('#lab-watt').value=b.dataset.preset;computeLab();state.labUsed=true;save();renderProgress();}));['lab-watt','lab-hours','lab-days','lab-price'].forEach(id=>$('#'+id).addEventListener('input',()=>{computeLab();state.labUsed=true;save();renderProgress();}));
let circuit=false;$('#circuit-toggle').addEventListener('click',()=>{circuit=!circuit;$('#virtual-bulb').classList.toggle('lit',circuit);$('#circuit-status').textContent=circuit?'电路闭合 · 虚拟LED点亮':'电路断开 · 灯不亮';$('#circuit-toggle').textContent=circuit?'断开开关':'闭合开关';});
function download(blob,name){
 const android=window.AndroidSave;const ios=window.webkit?.messageHandlers?.saveFile;
 if(android||ios){const reader=new FileReader();reader.onload=()=>{try{const data=String(reader.result);if(android)android.saveBase64(name,blob.type||'application/octet-stream',data);else ios.postMessage({name,data})}catch(e){toast('文件保存失败，请尝试网页版');console.error(e)}};reader.readAsDataURL(blob);return;}
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
// 知识测验，分数只用于本地学习
const QUIZ=[['一度电等于多少千瓦时？',['1 kWh','10 kWh','100 kWh'],0,'1度电=1千瓦时。'],['插排额定负载不足时，应该？',['继续插更多电器','减少负载并使用合适插座','用衣服盖住插排'],1,'使用时应注意额定负载和线路能力。'],['充电宝鼓包，正确做法是？',['停用并按规范安全处理','挤压恢复形状','拆开看看'],0,'鼓包属于电池异常信号。'],['Wi-Fi 5GHz 等于 5G 移动网络吗？',['完全一样','不一样','只有iPhone才一样'],1,'它们不是同一个通信概念。'],['蓝牙一般使用哪类通信？',['近距离无线电波','水声通信','可见光一直照射'],0,'蓝牙使用2.4GHz频段的无线通信。'],['电器起火，哪项行为是不安全的？',['优先撤离危险区域','安全条件下切断电源','向带电电器直接泼水'],2,'不能向仍带电的电器直接泼水。'],['设备耗电量估算需要？',['设备颜色','功率与时间','设备重量'],1,'电量≈功率×时间。'],['插头有焦味、异常发热时应？',['停止使用并请专业人员检查','继续使用','盖住散热'],0,'不要继续带故障使用。']];
const ACADEMY_LESSONS=[
 {icon:'🔌',tag:'第一课 · 居家用电',title:'从插排开始，认识安全用电',desc:'插排与固定线路都有额定负载。使用大功率电器前，要看设备说明、插座额定能力和线路情况。设备出现焦味、发烫、变形或接触不良时，不应带故障继续使用。',example:'把电暖器、电水壶和电磁炉同时插在一个排插上，并不能因为“插得下”就判定安全。',remember:'关键知识：插排不能超负荷；异常焦味立即停用。',link:'https://www.119.gov.cn/kp/hzyf/jt/2022/33833.shtml'},
 {icon:'🔋',tag:'第二课 · 电池与应急',title:'识别充电宝与电器异常',desc:'锂电池鼓包、破损、冒烟或异常发烫意味着需要停用。发生电气火情时，应优先撤离、呼叫救援，确保安全才能断电，不直接向仍带电设备泼水。',example:'鼓包的充电宝即使“还能充电”也应立即停止使用并依规范交由专业人员处理。',remember:'关键知识：鼓包停用；带电火情先保命、再求助。',link:'https://www.119.gov.cn/kp/hzyf/jt/2024/46530.shtml'},
 {icon:'📶',tag:'第三课 · 无线通信',title:'看不见的 Wi-Fi 和蓝牙',desc:'Wi-Fi 和蓝牙都采用无线电技术。常见蓝牙连接使用2.4 GHz附近的频段；Wi-Fi有2.4 GHz、5 GHz等频段。5 GHz Wi-Fi不等于运营商的5G移动网络。',example:'路由器藏在金属柜里，隔墙较远的房间Wi-Fi可能更弱，调整位置有时比更换设备更有效。',remember:'关键知识：蓝牙是无线电；5 GHz Wi-Fi ≠ 5G 手机网络。',link:'https://www.bluetooth.com/learn-about-bluetooth/tech-overview/'},
 {icon:'⚡',tag:'第四课 · 科学节能',title:'一度电究竟怎么计算？',desc:'1度电=1千瓦时（kWh）。电量（kWh）≈功率（W）×使用时间（小时）÷1000。真实电器功率可能随模式而变化，因此这种计算属于简化估算。',example:'100 W 的灯每天亮5小时、连续30天，估算耗电量=100×5×30÷1000=15度电。',remember:'关键知识：用电量看“功率×时间”，不是只看电器体积。',link:'https://www.energy.gov/energysaver/estimating-appliance-and-home-electronic-energy-use'}
];
let quizRun=null, academyStep=0;
function renderAcademy(){
 const learned=state.academyLearned.length,ready=learned===ACADEMY_LESSONS.length;
 const panel=$('#academy-area'); if(!panel)return;
 if(quizRun){panel.innerHTML='<div class="academy-in-progress">✦ 知识已经学完，正在进行8题巩固测试。</div>';$('#academy-status').textContent='测验中 · 请完成全部8题';return;}
 if(academyStep==='result'&&state.academyLatest){
  const result=state.academyLatest;
  panel.innerHTML=`<div class="academy-result"><div class="academy-score-ring">${result.score}<small>/8</small></div><h4>${result.score>=6?'这次学得很扎实！':'再复习一下，知识会更牢固'}</h4><p>已完成4节学习与8题检测。${result.wrongs.length?'下面是需要巩固的题目：':'全部答对，继续保持！'}</p>${result.wrongs.length?`<div class="review-list">${result.wrongs.map(x=>`<div><strong>${esc(x.question)}</strong><br><span>正确答案：${esc(x.answer)}</span><br><small>${esc(x.why)}</small></div>`).join('')}</div>`:''}<div class="academy-buttons"><button id="academy-repeat" class="btn secondary">重新学习</button><button id="academy-testagain" class="btn primary">再测一次 ↗</button></div></div>`;
  $('#academy-repeat').addEventListener('click',()=>{academyStep=0;state.academyLearned=[];save();renderAcademy()});
  $('#academy-testagain').addEventListener('click',()=>startQuiz('post'));
  $('#academy-status').textContent='已完成学习与测验 · 可复习错题';return;
 }
 if(ready){
  panel.innerHTML=`<div class="academy-ready"><div class="academy-ready-icon">🎓</div><h4>4节知识课已学完，测验已解锁！</h4><p>接下来用8道生活情景题检验学习成果，每题都有详细解析。随时可以回到知识卡复习。</p><div class="academy-buttons"><button id="academy-revisit" class="btn secondary">重看知识卡</button><button id="academy-start-quiz" class="btn primary">开始8题测试 ↗</button></div></div>`;
  $('#academy-revisit').addEventListener('click',()=>{academyStep=0;state.academyLearned=[];save();renderAcademy()});
  $('#academy-start-quiz').addEventListener('click',()=>startQuiz('post'));
  $('#academy-status').textContent='知识学习 4/4 · 已解锁答题';return;
 }
 const i=Number(academyStep)||0,l=ACADEMY_LESSONS[i];
 panel.innerHTML=`<div class="academy-card"><div class="academy-card-top"><span>正在学习 · ${esc(l.tag)}</span><span>${i+1} / 4</span></div><div class="lesson-progress-track"><i style="width:${(i+1)/4*100}%"></i></div><div class="academy-card-content"><div class="academy-card-icon">${l.icon}</div><div><h4>${esc(l.title)}</h4><p>${esc(l.desc)}</p></div></div><div class="lesson-example"><strong>生活例子</strong><p>${esc(l.example)}</p></div><div class="lesson-memory"><span>✦ 记住这个知识点</span><strong>${esc(l.remember)}</strong></div><a class="academy-ref" href="${l.link}" target="_blank" rel="noopener noreferrer">查看参考资料 ↗</a><div class="academy-buttons"><button class="btn secondary" id="academy-prev" ${i===0?'disabled':''}>← 上一课</button><button class="btn primary" id="academy-next">${i===3?'完成学习 · 解锁答题 ↗':'学会了 · 下一课 →'}</button></div></div>`;
 $('#academy-prev').addEventListener('click',()=>{if(i>0){academyStep=i-1;renderAcademy();}});
 $('#academy-next').addEventListener('click',()=>{if(!state.academyLearned.includes(i)){state.academyLearned.push(i);save()}academyStep=i<3?i+1:'ready';renderAcademy()});
 $('#academy-status').textContent=`学习进度 ${learned}/4节 · 完成全部4节后解锁答题`;
}
function startQuiz(mode){if(state.academyLearned.length<4){toast('请先学完4节科普知识，再解锁答题');renderAcademy();return;}quizRun={mode,i:0,score:0,answers:[]};academyStep='quiz';renderAcademy();renderQuiz();}
function renderQuiz(){if(!quizRun)return;const q=QUIZ[quizRun.i],answered=quizRun.answers[quizRun.i]!==undefined;$('#quiz-area').innerHTML=`<div class="academy-question"><div class="academy-card-top"><span>学习测验 · 第 ${quizRun.i+1} / 8 题</span><span>目前答对 ${quizRun.score} 题</span></div><div class="lesson-progress-track"><i style="width:${(quizRun.i+1)/8*100}%"></i></div><div class="quiz-q">${esc(q[0])}</div><div class="quiz-options">${q[1].map((x,i)=>`<button data-quizanswer="${i}" class="${answered&&q[2]===i?'correct':''} ${answered&&quizRun.answers[quizRun.i]===i&&i!==q[2]?'wrong':''}" ${answered?'disabled':''}>${'ABC'[i]} · ${esc(x)}</button>`).join('')}</div>${answered?`<div class="quiz-explain"><b>${quizRun.answers[quizRun.i]===q[2]?'✨ 正确！':'📖 再记住这个要点'}</b><br>${esc(q[3])}</div><button class="btn primary" id="quiz-next" style="margin-top:14px">${quizRun.i===7?'查看成绩与错题 →':'下一题 →'}</button>`:''}</div>`;}
$('#quiz-area').addEventListener('click',e=>{const a=e.target.closest('[data-quizanswer]');if(a&&quizRun&&quizRun.answers[quizRun.i]===undefined){const k=Number(a.dataset.quizanswer);quizRun.answers[quizRun.i]=k;if(k===QUIZ[quizRun.i][2])quizRun.score++;renderQuiz();return;}const n=e.target.closest('#quiz-next');if(n&&quizRun){if(quizRun.i<7){quizRun.i++;renderQuiz()}else{const score=quizRun.score,wrongs=quizRun.answers.map((answer,i)=>({question:QUIZ[i][0],answer:QUIZ[i][1][QUIZ[i][2]],why:QUIZ[i][3],wrong:answer!==QUIZ[i][2]})).filter(x=>x.wrong);const oldBest=typeof state.quiz.post==='number'?state.quiz.post:0;state.quiz.post=Math.max(oldBest,score);state.academyLatest={score,wrongs};state.points+=Math.max(0,score-oldBest)*2;save();toast('已完成先学后测，本机成绩与错题已保存');quizRun=null;academyStep='result';$('#quiz-area').innerHTML='';renderAcademy();renderProgress();}}});
function renderProgress(){const got=state.scenes.length,all=[['🛋️','客厅守护者',state.scenes.includes('living')],['🍵','厨房安全官',state.scenes.includes('kitchen')],['📶','无线知识家',state.scenes.includes('wireless')],['🔋','充电小达人',state.scenes.includes('charging')],['🛡️','自查实践者',Object.keys(state.check).length===8],['🌿','节能观察员',state.labUsed],['🏆','知识挑战者',state.quiz.pre!==null||state.quiz.post!==null],['✳','生活电子观察家',got===4]];$('#progress-points').textContent=state.points;$('#progress-scenes').textContent=got+' / 4';$('#progress-badges').textContent=all.filter(x=>x[2]).length;$('#badge-list').innerHTML=all.map(([icon,title,yes])=>`<div class="badge ${yes?'':'locked'}"><span>${icon}</span><strong>${title}</strong><small>${yes?'✓ 已解锁':'○ 待解锁'}</small></div>`).join('');const pre=state.quiz.pre,post=state.quiz.post;$('#quiz-scores').textContent=`本机学习后测：${post===null?'未完成':post+'/8'}${state.academyLatest?' · 可查看错题与知识卡':''}（本机记录，仅供学习）`;}
// 二维码，真实编码验证用合规QR核心。输入项目发布URL后才生成项目码，官方资料码直接有效。
const officialUrl='https://www.119.gov.cn/site1/kp/zjts/hz/2022/1064.shtml';
function makeQRCode(text){if(!window.QRCore)throw new Error('二维码库未加载');const qr=new QRCore.QRCode(0,QRCore.Level.M);qr.addData(text);qr.make();const N=qr.getModuleCount(),cell=6,pad=4,dim=(N+pad*2)*cell;let parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" viewBox="0 0 ${N+pad*2} ${N+pad*2}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/>`];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(qr.isDark(y,x))parts.push(`<rect x="${x+pad}" y="${y+pad}" width="1" height="1" fill="#262a26"/>`);parts.push('</svg>');return parts.join('');}
let ownQRCode='';try{$('#official-qr').innerHTML=makeQRCode(officialUrl)}catch(e){$('#official-qr').textContent='二维码无法显示，请使用下方官方资料链接';console.error(e)}
function getPublicUrl(){try{const url=new URL($('#qr-url').value.trim());if(url.protocol!=='https:'||!url.hostname||['localhost','127.0.0.1'].includes(url.hostname))throw Error('bad');return url.href;}catch{return null}}
$('#generate-qr').addEventListener('click',()=>{const url=getPublicUrl();if(!url){$('#qr-message').textContent='请输入真实的、已发布的 HTTPS 网址；本地文件路径不能生成可供他人访问的二维码。';toast('请填写公开HTTPS网址');return}try{ownQRCode=makeQRCode(url);$('#qr-project').innerHTML=ownQRCode;$('#qr-png').disabled=false;$('#qr-svg').disabled=false;$('#qr-message').textContent='二维码已生成，请用真实手机扫码测试是否能打开你的项目。';}catch(e){toast('二维码生成失败，请检查网址长度');console.error(e)}});
$('#qr-svg').addEventListener('click',()=>{if(ownQRCode)download(new Blob([ownQRCode],{type:'image/svg+xml;charset=utf-8'}),'智电生活_项目二维码.svg')});
$('#qr-png').addEventListener('click',()=>{if(!ownQRCode)return;const svg=new Blob([ownQRCode],{type:'image/svg+xml'}),url=URL.createObjectURL(svg),img=new Image();img.onload=()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1024,1024);ctx.drawImage(img,0,0,1024,1024);canvas.toBlob(blob=>{if(blob)download(blob,'智电生活_项目二维码.png');URL.revokeObjectURL(url)},'image/png')};img.onerror=()=>toast('PNG转换失败，可改下SVG');img.src=url;});
if(location.protocol==='https:'&&location.hostname&&!['localhost','127.0.0.1'].includes(location.hostname))$('#qr-url').value=location.href.split('#')[0];
let pendingInstall=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e;$('#pwa-install').hidden=false;});$('#pwa-install').addEventListener('click',async()=>{if(!pendingInstall){toast('请使用浏览器菜单添加到主屏幕');return;}pendingInstall.prompt();await pendingInstall.userChoice;pendingInstall=null;$('#pwa-install').hidden=true;});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./service-worker.js').catch(e=>console.warn('离线缓存注册失败',e));
// 初始渲染
renderScenes();renderCheck();renderEmergency('fire');renderLearn();renderProgress();renderAcademy();computeLab();
// 供研发自测的纯函数，只用于调试。命中示例：“电器着火怎么灭火” -> fire
window.SmartLifeDiagnostics={matchQuestion,estimate:(w,h,d,p)=>({kwh:w*h*d/1000,cost:w*h*d/1000*p}),version:'7.1'};
})();
