  const ADMIN_PASSWORD = 'admin2025'; /* ← altere aqui a palavra-passe de administrador */
  const ALLOWED_DOMAIN = 'ebsgzarco.pt';

  let records = JSON.parse(localStorage.getItem('anomalias_v2') || '[]');
  let isAdmin = false;
  let currentFilter = 'todos';

  /* Clock */
  function updateClock() {
    const n = new Date();
    document.getElementById('clock').textContent =
      n.toLocaleDateString('pt-PT') + '  ' + n.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'});
  }
  setInterval(updateClock, 1000); updateClock();

  /* Pre-fill */
  document.getElementById('f-data').value = new Date().toISOString().split('T')[0];
  const nw = new Date();
  document.getElementById('f-hora').value = String(nw.getHours()).padStart(2,'0')+':'+String(nw.getMinutes()).padStart(2,'0');

  /* Tabs */
  function switchTab(name) {
    document.querySelectorAll('.tab').forEach((t,i)=>t.classList.toggle('active',['form','log'][i]===name));
    document.getElementById('panel-form').classList.toggle('active', name==='form');
    document.getElementById('panel-log').classList.toggle('active', name==='log');
    if(name==='log') renderLog();
  }

  /* Email validation */
  function validateEmail(submit) {
    const val = document.getElementById('f-email').value.trim();
    const err = document.getElementById('email-error');
    const inp = document.getElementById('f-email');
    if(!submit && !val) { inp.classList.remove('invalid'); err.classList.remove('show'); return true; }
    const ok = val.toLowerCase().endsWith('@'+ALLOWED_DOMAIN) && val.indexOf('@') > 0;
    inp.classList.toggle('invalid', !ok);
    err.classList.toggle('show', !ok);
    return ok;
  }

  /* Helpers */
  function getSala() { const r=document.querySelector('input[name="sala"]:checked'); return r?r.value:''; }
  function getPrio() { const r=document.querySelector('input[name="prioridade"]:checked'); return r?r.value:'Baixa'; }
  function esc(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function save() { localStorage.setItem('anomalias_v2', JSON.stringify(records)); }

  /* Submit */
  function submitForm() {
    const email = document.getElementById('f-email').value.trim();
    if(!validateEmail(true)) { document.getElementById('f-email').focus(); return; }
    const data=document.getElementById('f-data').value, hora=document.getElementById('f-hora').value;
    const sala=getSala(), posto=document.getElementById('f-posto').value;
    const descricao=document.getElementById('f-descricao').value.trim();
    if(!data||!hora||!sala||!posto||!descricao) { alert('Por favor preencha todos os campos obrigatórios.'); return; }

    const rec = {
      id: Date.now(), email, data, hora, sala, posto,
      tipo: document.getElementById('f-tipo').value,
      prioridade: getPrio(), descricao, estado: 'Pendente',
      registadoEm: new Date().toISOString()
    };
    records.unshift(rec); save();

    document.getElementById('toast-ref').textContent = `Sala ${sala} · Posto ${posto} · #${String(rec.id).slice(-6)}`;
    showToast(); updateBadge();

    ['f-email','f-posto','f-descricao'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('f-email').classList.remove('invalid');
    document.getElementById('email-error').classList.remove('show');
    document.getElementById('f-tipo').value='';
    document.querySelectorAll('input[name="sala"]').forEach(r=>r.checked=false);
    document.getElementById('p-baixa').checked=true;
  }

  function showToast() {
    const t=document.getElementById('toast'); t.classList.add('show');
    setTimeout(()=>t.classList.remove('show'),3500);
  }

  function updateBadge() {
    document.getElementById('log-count-badge').textContent = records.length>0?`(${records.length})`:'';
  }

  /* Admin */
  function handleAdminBtn() {
    if(isAdmin){ logoutAdmin(); return; }
    document.getElementById('admin-pw').value='';
    document.getElementById('login-error').textContent='';
    document.getElementById('admin-modal').classList.add('show');
    setTimeout(()=>document.getElementById('admin-pw').focus(),150);
  }
  function closeModal() { document.getElementById('admin-modal').classList.remove('show'); }
  function handleOverlayClick(e) { if(e.target===document.getElementById('admin-modal')) closeModal(); }
  function doLogin() {
    if(document.getElementById('admin-pw').value===ADMIN_PASSWORD) {
      isAdmin=true; closeModal();
      document.getElementById('admin-toggle-btn').classList.add('active');
      document.getElementById('admin-btn-label').textContent='Admin ativo';
      document.getElementById('admin-notice').style.display='flex';
      renderLog();
    } else {
      document.getElementById('login-error').textContent='Palavra-passe incorreta.';
      document.getElementById('admin-pw').value=''; document.getElementById('admin-pw').focus();
    }
  }
  function logoutAdmin() {
    isAdmin=false;
    document.getElementById('admin-toggle-btn').classList.remove('active');
    document.getElementById('admin-btn-label').textContent='Administrador';
    document.getElementById('admin-notice').style.display='none';
    renderLog();
  }

  /* Filter */
  function filterLog(f,btn) {
    currentFilter=f;
    document.querySelectorAll('.filter-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active'); renderLog();
  }

  /* Toggle state */
  function toggleEstado(id) {
    if(!isAdmin) return;
    const r=records.find(x=>x.id===id);
    if(r){ r.estado=r.estado==='Pendente'?'Resolvido':'Pendente'; save(); renderLog(); }
  }

  /* Render */
  function renderLog() {
    let f=records;
    if(['Alta','Média','Baixa'].includes(currentFilter)) f=records.filter(r=>r.prioridade===currentFilter);
    else if(currentFilter==='Pendente'||currentFilter==='Resolvido') f=records.filter(r=>r.estado===currentFilter);

    document.getElementById('stat-total').textContent=records.length;
    document.getElementById('stat-pendente').textContent=records.filter(r=>r.estado==='Pendente').length;
    document.getElementById('stat-alta').textContent=records.filter(r=>r.prioridade==='Alta').length;
    document.getElementById('stat-resolvido').textContent=records.filter(r=>r.estado==='Resolvido').length;

    const list=document.getElementById('log-list');
    if(f.length===0){
      list.innerHTML=`<div class="log-empty"><div class="empty-icon">📋</div><p>${records.length===0?'Ainda não existem registos.':'Nenhum registo com este filtro.'}</p></div>`;
      return;
    }
    list.innerHTML=f.map(r=>{
      const pc=r.prioridade==='Alta'?'alta':r.prioridade==='Média'?'media':'baixa';
      const ec=r.estado==='Resolvido'?'resolvido':'pendente';
      const tipo=r.tipo?`<span class="tag">${esc(r.tipo)}</span>`:'';
      const estadoEl=isAdmin
        ?`<button class="status-btn ${ec}" onclick="toggleEstado(${r.id})">${r.estado} <span class="arrow">⇅</span></button>`
        :`<span class="status-badge ${ec}">${r.estado}</span>`;
      return`<div class="log-item">
        <div class="log-priority ${pc}"></div>
        <div>
          <div class="log-title">${esc(r.descricao)}</div>
          <div class="log-meta">
            <span class="tag">Sala ${r.sala}</span>
            <span class="tag">Posto ${r.posto}</span>
            ${tipo}
            <span class="tag email-tag">${esc(r.email)}</span>
          </div>
          ${estadoEl}
        </div>
        <div class="log-time">${r.data.split('-').reverse().join('/')}<br>${r.hora}</div>
      </div>`;
    }).join('');
  }
  updateBadge();
