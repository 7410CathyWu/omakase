/* Programme-owned checkboxes. The database is authoritative; pending writes stay visible. */
const applicationChecklist = {catalog:null,programs:{},loaded:false,loadError:'',queue:Promise.resolve(),pending:new Map(),errors:new Map(),expanded:null};
function applicationChecklistPending(){return applicationChecklist.pending.size>0||applicationChecklist.errors.size>0;}
async function flushApplicationChecklists(){await applicationChecklist.queue;if(applicationChecklist.errors.size)throw Error('A checklist change has not saved. Retry it before leaving.');}
function checklistUrl(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}}
function checklistCanonicalUrl(value){try{const u=new URL(value);return u.hostname.toLowerCase()+decodeURIComponent(u.pathname).toLowerCase().replace(/\/$/,'')+u.search;}catch{return '';}}
function checklistCatalog(program){
 const item=applicationRequirementCatalog.programs[program.writing_key];
 const known=item&&(item.official_urls||[item.source]).some(url=>checklistCanonicalUrl(url)===checklistCanonicalUrl(program.official_url));
 const base=known?item:{requirements:[],source:program.official_url};
 return {...base,verified:!!known,requirements:[...base.requirements,...localRequirements(program)]};
}
function checklistPrograms(){
 const data=typeof researchState==='undefined'?null:researchState.data;if(!data)return [];
 return data.programs.filter(p=>!p.archived&&!data.schools.find(s=>s.id===p.school_id)?.archived).map(program=>({program,school:data.schools.find(s=>s.id===program.school_id),catalog:checklistCatalog(program)}));
}
function checklistError(id){return [...applicationChecklist.errors.values()].find(e=>e.programId===String(id));}
function checklistChecked(id,key){const pending=applicationChecklist.pending.get(id+':'+key);return pending?pending.checked:Boolean(applicationChecklist.programs[id]?.[key]?.checked);}
function checklistDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return '暂未设置';return new Intl.DateTimeFormat('zh-CN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z'));}
function checklistDeadline(program,catalog){
 if(catalog?.deadline_instant)return new Intl.DateTimeFormat('zh-CN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'}).format(new Date(catalog.deadline_instant));
 return checklistDate(catalog?.deadline||program.deadline);
}
function renderChecklistRow(program,school,item){
 const checked=checklistChecked(program.id,item.key),pending=applicationChecklist.pending.has(program.id+':'+item.key),tag=item.necessity==='Required'?'':item.necessity;
 return `<div class="requirement-row ${checked?'is-checked':''}"><label class="requirement-main"><input type="checkbox" data-application-check="${program.id}" data-requirement-key="${escapeHtml(item.key)}" aria-label="${escapeHtml(school.mark||school.name)} ${escapeHtml(program.short_name||program.name)}: ${escapeHtml(item.title)}" ${checked?'checked':''} ${pending?'disabled':''}><span><span class="requirement-name">${escapeHtml(item.title)}</span>${tag?`<span class="requirement-kind" data-kind="${escapeHtml(tag)}">${escapeHtml(requirementLabels[tag]||tag)}</span>`:''}<span class="requirement-detail">${escapeHtml(item.detail)}</span></span></label><span class="apply-material-tools">${checklistUrl(item.source)?`<a class="requirement-source" href="${escapeHtml(checklistUrl(item.source))}" target="_blank" rel="noopener noreferrer" aria-label="原文 · ${escapeHtml(item.title)}" title="查看原文">↗</a>`:''}${item.localId?`<button type="button" data-apply-material="${program.id}" data-resource-id="${item.localId}" aria-label="编辑材料">${icon('pen')}</button>`:''}</span></div>`;
}
function renderApplicationChecklist(){
 const data=applicationChecklist,rows=checklistPrograms().sort((a,b)=>Number(lowerPriority(a.program.id))-Number(lowerPriority(b.program.id)));
 if(data.expanded===null&&rows.length)data.expanded=new Set([String(rows[0].program.id)]);
 const body=!data.loaded?'<p class="checklist-empty">加载中…</p>':data.loadError?`<p class="checklist-empty" role="alert">${escapeHtml(data.loadError)} <button type="button" data-checklist-reload>重试</button></p>`:rows.map(({program,school,catalog})=>{
  const primary=(catalog?.requirements||[]).filter(r=>r.necessity==='Required'),extra=(catalog?.requirements||[]).filter(r=>r.necessity!=='Required');
  const done=primary.filter(r=>checklistChecked(program.id,r.key)).length,status=checklistError(program.id),pending=[...data.pending.values()].some(p=>p.programId===String(program.id));
  const source=checklistUrl(catalog?.source||program.official_url),label=(school.mark||school.name)+' · '+(program.short_name||program.name);
  return `<details class="application-checklist-card" data-checklist-program="${program.id}" ${data.expanded?.has(String(program.id))?'open':''}><summary><span class="checklist-project"><i style="background:${escapeHtml(school.color||'currentColor')}" aria-hidden="true"></i><strong>${escapeHtml(label)}</strong>${lowerPriority(program.id)?'<small class="requirement-kind">低优先级</small>':''}<span class="checklist-count" data-checklist-count>${primary.length?done+' / '+primary.length:''}</span></span><span class="checklist-ddl"><span>DDL</span><time title="${escapeHtml(catalog?.deadline_label||'已保存的截止日期')}">${escapeHtml(checklistDeadline(program,catalog))}</time>${catalog?.conflict?'<span class="checklist-deadline-flag" title="官网日期有出入">待核实</span>':''}</span></summary><div class="checklist-content">
  ${catalog?.conflict?`<details class="checklist-notice"><summary>${escapeHtml(catalog.conflict.label)}</summary><p>${escapeHtml(catalog.conflict.detail)}</p>${catalog.conflict.sources.map((url,i)=>`<a href="${escapeHtml(checklistUrl(url))}" target="_blank" rel="noopener noreferrer">${i?'院系页面':'网申页面'} ↗</a>`).join(' · ')}</details>`:''}
  ${catalog?.notice?`<p class="checklist-notice">${escapeHtml(catalog.notice)}</p>`:''}
  ${catalog?.deadline&&program.deadline&&program.deadline!==catalog.deadline?`<p class="checklist-target">个人目标日期: ${escapeHtml(checklistDate(program.deadline))}</p>`:''}
  ${primary.map(r=>renderChecklistRow(program,school,r)).join('')||'<p class="checklist-empty">暂无已确认的必交材料。</p>'}
  ${extra.length?`<details class="checklist-extra"><summary>其他材料 <span>${extra.length}</span></summary>${extra.map(r=>renderChecklistRow(program,school,r)).join('')}</details>`:''}
  <footer class="checklist-footer">${source?`<a href="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">${catalog.verified?'官方要求':'项目官网'} ↗</a>`:''}<button type="button" data-apply-material="${program.id}">＋ 添加材料</button>${writingSchoolSuites[program.writing_key]?`<button type="button" data-apply-open="${program.id}">文书与链接 →</button>`:''}${catalog.verified?`<span>预设核对日期  ${escapeHtml(data.catalog.verified_on)}</span>`:''}</footer>
  <div class="checklist-save" data-checklist-save data-save-state="${status?'error':pending?'saving':'saved'}" role="status">${status?escapeHtml(status.message)+' <button type="button" data-checklist-retry="'+program.id+'">重试</button>':pending?'保存中…':''}</div>
  </div></details>`;
 }).join('');
 return `<aside class="application-checklists" aria-label="Application checklists"><header class="checklist-header"><h3>Applications</h3><span>北京时间</span></header><div class="apply-link-bar"><button type="button" data-apply-preferences>申请偏好</button><button type="button" data-apply-new>＋ 新增项目</button></div>${body}</aside>`;
}
function refreshChecklistCard(programId){
 const node=document.querySelector('[data-checklist-program="'+CSS.escape(String(programId))+'"]');if(!node)return;
 const row=checklistPrograms().find(x=>String(x.program.id)===String(programId));if(!row)return;
 for(const input of node.querySelectorAll('[data-application-check]')){input.checked=checklistChecked(programId,input.dataset.requirementKey);input.disabled=applicationChecklist.pending.has(programId+':'+input.dataset.requirementKey);input.closest('.requirement-row').classList.toggle('is-checked',input.checked);}
 const primary=(row.catalog?.requirements||[]).filter(r=>r.necessity==='Required');node.querySelector('[data-checklist-count]').textContent=primary.length?primary.filter(r=>checklistChecked(programId,r.key)).length+' / '+primary.length:'';
 const status=node.querySelector('[data-checklist-save]'),error=checklistError(programId),pending=[...applicationChecklist.pending.values()].some(x=>x.programId===String(programId));status.dataset.saveState=error?'error':pending?'saving':'saved';status.innerHTML=error?escapeHtml(error.message)+' <button type="button" data-checklist-retry="'+programId+'">重试</button>':pending?'保存中…':'';
}
function saveApplicationCheck(programId,key,checked){
 programId=String(programId);const token=programId+':'+key;if(applicationChecklist.pending.has(token))return;
 const change={programId,key,checked};applicationChecklist.pending.set(token,change);applicationChecklist.errors.delete(token);refreshChecklistCard(programId);document.dispatchEvent(new Event('storta:write-state'));
 applicationChecklist.queue=applicationChecklist.queue.catch(()=>{}).then(async()=>{
  try{const previous=applicationChecklist.programs[programId]?.[key];const response=await fetch('/api/application-checklists/'+programId,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,checked,base_updated_at:previous?.updated_at||''})});const result=await response.json();if(result.checks)applicationChecklist.programs[programId]=result.checks;if(!response.ok)throw Error(result.error||'清单未保存。');}
  catch(error){applicationChecklist.errors.set(token,{...change,message:error.message});}
  finally{applicationChecklist.pending.delete(token);refreshChecklistCard(programId);document.dispatchEvent(new Event('storta:write-state'));}
 });
}
async function loadApplicationChecklists(){
 applicationChecklist.loaded=false;applicationChecklist.loadError='';
 try{const catalog=applicationRequirementCatalog,checks=await api('/api/application-checklists');applicationChecklist.catalog=catalog;applicationChecklist.programs=checks.programs;}
 catch(error){applicationChecklist.loadError='申请清单加载失败。';}
 finally{applicationChecklist.loaded=true;if(state.module==='timeline'&&!document.querySelector('#itemDialog:not(.hidden),dialog[open]'))await updateUI();}
}
document.addEventListener('change',event=>{const input=event.target.closest('[data-application-check]');if(input)saveApplicationCheck(input.dataset.applicationCheck,input.dataset.requirementKey,input.checked);});
document.addEventListener('toggle',event=>{const card=event.target;if(!card.matches?.('[data-checklist-program]')||!card.isConnected)return;const id=card.dataset.checklistProgram;if(card.open)applicationChecklist.expanded?.add(id);else applicationChecklist.expanded?.delete(id);},true);
document.addEventListener('click',event=>{const retry=event.target.closest('[data-checklist-retry]');if(retry){const change=checklistError(retry.dataset.checklistRetry);if(change)saveApplicationCheck(change.programId,change.key,change.checked);}if(event.target.closest('[data-checklist-reload]'))void loadApplicationChecklists();});
void loadApplicationChecklists();
