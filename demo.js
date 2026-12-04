const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const stateNames = { '06':'Haryana','07':'Delhi','08':'Rajasthan','09':'Uttar Pradesh','19':'West Bengal','24':'Gujarat','27':'Maharashtra','29':'Karnataka','32':'Kerala','33':'Tamil Nadu','26':'Dadra and Nagar Haveli and Daman and Diu' };
const titleMap = { search:'Taxpayer search', additional:'Verification details', pan:'PAN to GSTIN', status:'GSTIN status', returns:'Returns tracker' };
const stateName = code => stateNames[code] || `State code ${code || '—'}`;
const pill = status => `<span class="status${String(status).toLowerCase()==='active'?'':String(status).toLowerCase()==='provisional'?' provisional':['inactive','cancelled'].includes(String(status).toLowerCase())?' inactive':' suspended'}">${esc(status || 'Unknown')}</span>`;
const item = (label, value) => `<div class="data-item"><small>${esc(label)}</small><b>${esc(value || '—')}</b></div>`;
const empty = (icon, title, copy) => `<div class="empty-card"><div class="empty-symbol">${icon}</div><b>${esc(title)}</b><p>${esc(copy)}</p></div>`;
const toast = message => { const el=$('#toast'); el.textContent=message; el.classList.add('show'); clearTimeout(window.toastTimeout); window.toastTimeout=setTimeout(()=>el.classList.remove('show'),2500); };

function render(operation, d) {
  if (operation === 'search') {
    const a=d.pradr?.addr||{}; const nature=d.pradr?.ntr||d.nba||[];
    return `<article class="result-card"><div class="result-head"><div><h3>${esc(d.lgnm)}</h3><p>${esc(d.tradeNam)} · ${esc(d.ctb)}</p></div>${pill(d.sts)}</div><div class="data-grid">${item('GSTIN',d.gstin)}${item('Registration date',d.rgdt)}${item('Taxpayer type',d.dty)}${item('e-Invoice',d.einvoiceStatus)}${item('Registration updated',d.lstupdt)}${item('State jurisdiction',d.stj)}${item('Jurisdiction code',d.stjCd)}${item('Center jurisdiction',d.ctj)}</div></article><article class="result-card"><div class="section-title"><h3>Principal place of business</h3><small>Taxpayer search response</small></div><div class="address-block"><b>${esc(a.bnm)}</b><br>${esc([a.st,a.loc].filter(Boolean).join(', '))}<br>${esc([a.stcd,a.pncd].filter(Boolean).join(' · '))}</div><div class="section-title" style="margin-top:18px"><h3>Nature of business</h3></div>${nature.map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</article>`;
  }
  if (operation === 'additional') return `<article class="result-card"><div class="result-head"><div><h3>Additional verification</h3><p>${esc(d.legalName)}</p></div>${pill(d.status)}</div><div class="data-grid">${item('GSTIN',d.gstin)}${item('PAN',d.pan)}${item('Registration status',d.status)}${item('State',`${d.stateName} (${d.stateCode})`)}${item('Registration start date',d.regStartDate)}${item('Business nature',d.bussNature)}${item('Valid GSTIN',d.validGstin?'Yes':'No')}</div></article>`;
  if (operation === 'status') return `<article class="result-card"><div class="result-head"><div><h3>GSTIN validation result</h3><p>${esc(d.gstin)}</p></div>${pill(d.status)}</div><div class="data-grid">${item('GSTIN',d.gstin)}${item('Valid GSTIN',d.validGstin?'Yes':'No')}${item('State',d.stateName)}${item('State code',d.stateCode)}</div></article>`;
  if (operation === 'pan') return `<article class="result-card"><div class="result-head"><div><h3>GST registrations for ${esc(d.panNum)}</h3><p>${d.gstinResList.length} registration(s) returned</p></div></div><div class="table-wrap"><table><thead><tr><th>GSTIN</th><th>State</th><th>Authorization status</th></tr></thead><tbody>${d.gstinResList.map(x=>`<tr><td><b>${esc(x.gstin)}</b></td><td>${esc(stateName(x.stateCd))}</td><td>${pill(x.authStatus)}</td></tr>`).join('')}</tbody></table></div></article>`;
  const rows=d.EFiledlist||[];
  return `<article class="result-card"><div class="result-head"><div><h3>Return filing records</h3><p>Financial year ${esc(d.fy)} · ${rows.length} records</p></div></div>${rows.length?`<div class="table-wrap"><table><thead><tr><th>Return period</th><th>Return type</th><th>Filing date</th><th>ARN</th><th>Status</th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${esc(x.ret_prd)}</b></td><td>${esc(x.rtntype)}</td><td>${esc(x.dof||'—')}</td><td>${esc(x.arn||'—')}</td><td>${pill(x.status)}</td></tr>`).join('')}</tbody></table></div><div class="subtle-note">Filing history shown here is illustrative sample data.</div>`:empty('↗','No return records','No entries match these filters.')}</article>`;
}

function selectPage(page) {
  $$('.page-view').forEach(view=>view.classList.toggle('active',view.id===`page-${page}`));
  $$('.nav-item').forEach(button=>button.classList.toggle('active',button.dataset.page===page));
  $('#pageTitle').textContent=titleMap[page]||'GSTIN workspace'; $('#crumbLabel').textContent=titleMap[page]||'GSTIN workspace';
}
$('#mainNav').addEventListener('click', e=>{const b=e.target.closest('[data-page]'); if(b)selectPage(b.dataset.page);});
$('#brandHome').addEventListener('click',e=>{e.preventDefault();selectPage('search');});

for (const form of $$('form[data-api]')) form.addEventListener('submit', async e=>{
  e.preventDefault(); const op=form.dataset.api; const button=$('button[type="submit"]',form); const label=button.innerHTML;
  const slot=$(`#result-${op}`); const values=new FormData(form); const params=new URLSearchParams();
  for(const [key,value] of values) params.set(key,String(value).trim().toUpperCase() && key!=='fy' && key!=='type' ? String(value).trim().toUpperCase() : String(value));
  params.set('action', op==='pan'?'TPPAN':op==='returns'?'RETTRACK':'TP');
  button.disabled=true; button.textContent='Loading…'; slot.innerHTML=empty('…','Loading response','Reading the sample API response metadata.');
  const endpoint={search:'search',pan:'pan-search',returns:'returns',additional:'verification/additional',status:'verification/status'}[op];
  try { const res=await fetch(`/api/gstin/${endpoint}?${params}`);
    const data=await res.json(); if(!res.ok)throw new Error(data.message||'No matching demo response.');
    slot.innerHTML=render(op,data); toast(`${titleMap[op]} response loaded.`);
  } catch(error) { slot.innerHTML=empty('!','We couldn’t load this result',error.message||'Please check the input and try again.'); }
  finally {button.disabled=false;button.innerHTML=label;}
});

const sampleSelect=$('#sampleSelect'); let samples=[];
async function loadSamples(){ try {const r=await fetch('/api/demo/samples');samples=await r.json();sampleSelect.innerHTML='<option value="">Choose sample…</option>'+samples.map((x,i)=>`<option value="${i}">${esc(x.gstin)} · ${esc(x.legalName)}</option>`).join('');if(samples[0]){sampleSelect.value='0';$$('input[name="gstin"]').forEach(i=>i.value=samples[0].gstin);$('#panInput').value=samples[0].pan;$('#searchGstin').form.requestSubmit();}}catch{sampleSelect.innerHTML='<option>Demo metadata unavailable</option>';}}
sampleSelect.addEventListener('change',()=>{const item=samples[Number(sampleSelect.value)];if(!item)return;$$('input[name="gstin"]').forEach(i=>i.value=item.gstin);$('#panInput').value=item.pan;$('.page-view.active form')?.requestSubmit();});
const about=$('#aboutDialog');$('#aboutButton').addEventListener('click',()=>about.showModal());$('#closeAbout').addEventListener('click',()=>about.close());$('#doneAbout').addEventListener('click',()=>about.close());about.addEventListener('click',e=>{if(e.target===about)about.close();});
void loadSamples();
