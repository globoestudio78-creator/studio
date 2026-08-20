// --- DOM HELPERS ---
const $ = (selector) => document.querySelector(selector);
const render = (template) => {
  $('#app').innerHTML = template;
  lucide.createIcons();
};

// --- STATE ---
let user = JSON.parse(localStorage.getItem('user')) || null;
let schedules = [];
let teachers = [];
let stats = { total: 0, confirmed: 0, absent: 0, pending: 0 };
let currentTab = 'horarios';
let labBookings = [];
let certificates = [];

// --- API ---
const api = {
  async post(url, data) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  async get(url) {
    const res = await fetch(url);
    return res.json();
  },
  async patch(url, data) {
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  async delete(url) {
    const res = await fetch(url, { method: 'DELETE' });
    return res.json();
  }
};

// --- VIEWS ---

const LandingView = () => `
  <div class="min-h-screen flex flex-col">
    <nav class="h-20 flex items-center justify-between px-10 bg-white border-b border-slate-200">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center font-bold text-white text-xl">S</div>
        <span class="text-xl font-extrabold text-slate-900 tracking-tight">Studia</span>
      </div>
      <button onclick="actions.showLoginModal()" class="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-indigo-900/20">
        Entrar no Sistema
      </button>
    </nav>

    <main class="max-w-7xl mx-auto px-10 py-20 grid lg:grid-cols-2 gap-16 items-center">
      <div>
        <div class="inline-block bg-indigo-100 text-indigo-700 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full mb-6">
          SQL Edition
        </div>
        <h1 class="text-6xl font-extrabold text-slate-900 leading-[1.1] mb-8 tracking-tighter">
          A gestão escolar, <span class="text-indigo-600">redefinida.</span>
        </h1>
        <p class="text-lg text-slate-500 mb-10 font-medium leading-relaxed">
          Simplifique o controle de horários e a gestão de presença com uma interface intuitiva e banco de dados SQL robusto.
        </p>
        <div class="flex gap-4">
          <button onclick="actions.showLoginModal()" class="bg-slate-900 text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-slate-200">
            Começar Agora
          </button>
        </div>
      </div>
      <div class="relative bg-white p-10 rounded-[2.5rem] shadow-2xl border border-slate-100">
        <h3 class="font-extrabold text-2xl mb-8">Demonstração</h3>
        <div class="space-y-4">
          <div class="flex items-center p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div class="w-12 border-r pr-4 mr-4 text-center font-bold">08:00</div>
            <div class="flex-1 font-bold">Matemática</div>
            <div class="px-3 py-1 bg-indigo-600 text-white text-[10px] font-bold rounded-full">AGENDADA</div>
          </div>
          <div class="flex items-center p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div class="w-12 border-r pr-4 mr-4 text-center font-bold">10:00</div>
            <div class="flex-1 font-bold">História</div>
            <div class="px-3 py-1 bg-emerald-500 text-white text-[10px] font-bold rounded-full">CONFIRMADA</div>
          </div>
        </div>
      </div>
    </main>

    <!-- Login Modal -->
    <div id="login-modal" class="fixed inset-0 z-50 flex items-center justify-center p-4 hidden">
      <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onclick="actions.hideLoginModal()"></div>
      <div class="bg-white w-full max-w-md rounded-3xl p-8 relative z-10 shadow-2xl">
        <h3 class="text-2xl font-bold mb-6">Login do Sistema</h3>
        <p class="text-slate-500 text-sm mb-6 font-medium">Use seu e-mail para acessar o painel de professor ou administrador.</p>
        <div class="space-y-4">
          <input type="email" id="login-email" placeholder="nome@escola.pr.gov.br" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none">
          <button onclick="actions.login()" class="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold shadow-lg shadow-indigo-900/20">Entrar</button>
        </div>
      </div>
    </div>
  </div>
`;

const TeacherView = () => `
  <div class="min-h-screen">
    <header class="h-20 bg-white border-b border-slate-200 px-10 flex items-center justify-between sticky top-0 z-10 shadow-sm print:hidden">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center font-bold text-white text-xl">S</div>
        <div>
          <h2 class="text-sm font-extrabold">${user.displayName}</h2>
          <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest">${user.role}</p>
        </div>
      </div>
      <div class="flex gap-4">
        <button onclick="actions.showCertModal()" class="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2">
            <i data-lucide="file-plus" size="18"></i> Enviar Atestado
        </button>
        <button onclick="actions.logout()" class="p-2.5 bg-slate-100 rounded-xl text-slate-400 hover:text-rose-600 transition-all border border-slate-200">
            <i data-lucide="log-out" size="18"></i>
        </button>
      </div>
    </header>

    <main class="max-w-4xl mx-auto px-10 py-12 space-y-8 print:p-0">
      <div class="flex items-center justify-between print:hidden">
        <div>
          <h1 class="text-3xl font-extrabold text-slate-900 tracking-tight">Meus Horários</h1>
          <p class="text-slate-500 font-medium">Confirme sua presença ou informe ausência.</p>
        </div>
        <button onclick="actions.refreshSchedules()" class="bg-indigo-50 text-indigo-600 px-5 py-2.5 rounded-xl font-bold flex items-center gap-2">
          <i data-lucide="refresh-cw" size="18"></i> Atualizar
        </button>
      </div>

      <div class="grid gap-6">
        ${schedules.map(s => `
          <div class="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm flex items-center justify-between print:shadow-none print:border-slate-300">
            <div class="flex items-center gap-6">
              <div class="w-16 text-center border-r pr-6 shrink-0">
                <p class="text-lg font-black">${s.startTime.split(':')[0]}</p>
                <p class="text-[10px] text-slate-400 font-bold uppercase">${s.startTime.split(':')[1]} min</p>
              </div>
              <div>
                <h3 class="text-xl font-extrabold mb-1">${s.subject}</h3>
                <div class="flex gap-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <span>${s.room}</span>
                  <span>${s.date}</span>
                </div>
              </div>
            </div>
            <div class="flex flex-col gap-3 min-w-[200px] print:hidden">
              <div class="text-center py-2 bg-slate-50 rounded-xl border text-[10px] font-black uppercase tracking-widest ${
                s.status === 'confirmed' ? 'text-indigo-600' : s.status === 'absent' ? 'text-rose-500' : s.status === 'vaga' ? 'text-rose-600 font-black' : 'text-amber-500'
              }">
                ${s.status === 'vaga' ? 'AULA VAGA' : (s.status === 'confirmed' ? 'Confirmado' : s.status === 'absent' ? 'Ausente' : 'Pendente')}
              </div>
              ${s.status !== 'vaga' ? `
                <div class="grid grid-cols-2 gap-2">
                  <button onclick="actions.updateStatus(${s.id}, 'confirmed')" class="py-2.5 rounded-xl border text-[10px] font-black uppercase tracking-widest bg-white hover:bg-indigo-600 hover:text-white transition-all">VOU</button>
                  <button onclick="actions.updateStatus(${s.id}, 'absent')" class="py-2.5 rounded-xl border text-[10px] font-black uppercase tracking-widest bg-white hover:bg-rose-500 hover:text-white transition-all">NÃO VOU</button>
                </div>
              ` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </main>
    
    ${CertModal()}
  </div>
`;

const CreateModal = () => `
  <!-- Same Create Modal logic but with current state -->
  <div id="create-modal" class="fixed inset-0 z-50 flex items-center justify-center p-4 hidden">
    <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onclick="actions.hideCreateModal()"></div>
    <div class="bg-white w-full max-w-lg rounded-3xl p-8 relative z-10 shadow-2xl">
      <h3 class="text-2xl font-bold mb-8">Novo Agendamento</h3>
      <form onsubmit="actions.createSchedule(event)" class="space-y-4">
        <input type="text" id="form-subject" placeholder="Matéria" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" required>
        <div class="grid grid-cols-2 gap-4">
          <input type="date" id="form-date" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" required>
          <input type="text" id="form-room" placeholder="Sala" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" required>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <input type="time" id="form-start" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" value="08:00" required>
          <input type="time" id="form-end" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" value="09:00" required>
        </div>
        <select id="form-teacher" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" required>
          <option value="">Selecione o Professor</option>
          ${teachers.map(t => `<option value="${t.uid}">${t.displayName}</option>`).join('')}
        </select>
        <div class="flex gap-4 pt-4">
          <button type="button" onclick="actions.hideCreateModal()" class="flex-1 py-3 border rounded-xl font-bold hov:bg-slate-50">Cancelar</button>
          <button type="submit" class="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold shadow-lg">Criar Horário</button>
        </div>
      </form>
    </div>
  </div>
`;

const LabModal = () => `
  <div id="lab-modal" class="fixed inset-0 z-50 flex items-center justify-center p-4 hidden">
    <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onclick="actions.hideLabModal()"></div>
    <div class="bg-white w-full max-w-lg rounded-3xl p-8 relative z-10 shadow-2xl">
      <h3 class="text-2xl font-bold mb-8">Reservar Laboratório</h3>
      <form onsubmit="actions.createLabBooking(event)" class="space-y-4">
        <select id="lab-type" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" required>
          <option value="info">Informática</option>
          <option value="chem">Química</option>
        </select>
        <input type="date" id="lab-date" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" required>
        <div class="grid grid-cols-2 gap-4">
          <input type="time" id="lab-start" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" required>
          <input type="time" id="lab-end" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" required>
        </div>
        <div class="flex gap-4 pt-4">
          <button type="button" onclick="actions.hideLabModal()" class="flex-1 py-3 border rounded-xl font-bold">Cancelar</button>
          <button type="submit" class="flex-1 bg-slate-900 text-white py-3 rounded-xl font-bold">Reservar</button>
        </div>
      </form>
    </div>
  </div>
`;

const CertModal = () => `
  <div id="cert-modal" class="fixed inset-0 z-50 flex items-center justify-center p-4 hidden">
    <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onclick="actions.hideCertModal()"></div>
    <div class="bg-white w-full max-w-lg rounded-3xl p-8 relative z-10 shadow-2xl">
      <h3 class="text-2xl font-bold mb-8">Enviar Atestado Médico</h3>
      <form onsubmit="actions.submitCert(event)" class="space-y-4">
        <p class="text-xs text-slate-500 font-bold uppercase mb-2">Atenção: Ao aprovar este atestado, suas aulas do dia serão marcadas automaticamente como "Aulas Vagas".</p>
        <input type="date" id="cert-date" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold" required>
        <textarea id="cert-reason" placeholder="Motivo da ausência" class="w-full bg-slate-50 border p-3 rounded-xl outline-none font-bold min-h-[100px]" required></textarea>
        <div class="flex gap-4 pt-4">
          <button type="button" onclick="actions.hideCertModal()" class="flex-1 py-3 border rounded-xl font-bold">Cancelar</button>
          <button type="submit" class="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold">Enviar</button>
        </div>
      </form>
    </div>
  </div>
`;

const AdminView = () => `
  <div class="flex h-screen overflow-hidden print:overflow-visible">
    <!-- Sidebar -->
    <aside class="w-64 bg-slate-900 flex flex-col p-6 text-slate-400 print:hidden">
      <div class="flex items-center gap-3 text-white mb-10">
        <div class="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center font-bold">S</div>
        <span class="font-bold text-xl">Studia</span>
      </div>
      <nav class="space-y-1 flex-1">
        ${SidebarBtn('horarios', 'calendar', 'Horários')}
        ${SidebarBtn('labs', 'test-tube', 'Laboratórios')}
        ${SidebarBtn('atestados', 'file-text', 'Atestados')}
        ${SidebarBtn('relatorios', 'bar-chart', 'Relatórios')}
      </nav>
      <button onclick="actions.logout()" class="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-slate-800 transition-all font-bold">
        <i data-lucide="log-out"></i> Sair
      </button>
    </aside>

    <main class="flex-1 flex flex-col bg-slate-50 overflow-hidden print:bg-white print:overflow-visible">
      <header class="h-20 bg-white border-b border-slate-200 px-10 flex items-center justify-between shrink-0 print:hidden">
        <h2 class="font-bold text-lg">Direção</h2>
        <div class="flex gap-4">
          <button onclick="window.print()" class="bg-slate-100 text-slate-600 px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-200 transition-all">
            <i data-lucide="printer"></i> Imprimir PDF
          </button>
          <button onclick="actions.showCreateModal()" class="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg shadow-indigo-900/20 flex items-center gap-2">
            <i data-lucide="plus"></i> Novo Horário
          </button>
        </div>
      </header>

      <div class="p-10 flex-1 overflow-y-auto space-y-8 print:p-0">
        ${currentTab === 'horarios' ? HorariosTab() : ''}
        ${currentTab === 'labs' ? LabsTab() : ''}
        ${currentTab === 'atestados' ? AtestadosTab() : ''}
        ${currentTab === 'relatorios' ? RelatoriosTab() : ''}
      </div>
    </main>

    <!-- Modals... -->
    ${CreateModal()}
  </div>
`;

const SidebarBtn = (id, icon, label) => `
  <button onclick="actions.switchTab('${id}')" 
    class="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold ${currentTab === id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40' : 'hover:bg-slate-800 hover:text-white'}">
    <i data-lucide="${icon}"></i> ${label}
  </button>
`;

const HorariosTab = () => `
  <h3 class="text-2xl font-black text-slate-900 print:mb-4">Grade de Horários</h3>
  <div class="bg-white rounded-3xl border overflow-hidden shadow-sm print:border-none print:shadow-none">
    <table class="w-full text-left">
      <thead class="bg-slate-50 text-[10px] font-black text-slate-400 uppercase border-b">
        <tr>
          <th class="px-8 py-5">Matéria</th>
          <th class="px-8 py-5">Horário / Data</th>
          <th class="px-8 py-5">Professor</th>
          <th class="px-8 py-5">Local</th>
          <th class="px-8 py-5 text-center">Status</th>
          <th class="px-8 py-5 print:hidden"></th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-50">
        ${schedules.map(s => `
          <tr class="${s.status === 'vaga' ? 'bg-rose-50' : 'hover:bg-slate-50'} transition-all">
            <td class="px-8 py-5 font-bold">${s.subject}</td>
            <td class="px-8 py-5">
              <div class="text-sm font-bold">${s.startTime}</div>
              <div class="text-[10px] text-slate-400 uppercase font-bold">${s.date}</div>
            </td>
            <td class="px-8 py-5 text-sm">${s.teacherName}</td>
            <td class="px-8 py-5 text-sm">${s.room}</td>
            <td class="px-8 py-5">
              <div class="flex justify-center">
                <span class="text-[10px] font-black uppercase px-3 py-1 rounded-full ${
                  s.status === 'confirmed' ? 'bg-indigo-100 text-indigo-700' : 
                  s.status === 'vaga' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-500'
                }">${s.status === 'vaga' ? 'AULA VAGA' : s.status}</span>
              </div>
            </td>
            <td class="px-8 py-5 text-right print:hidden">
              <button onclick="actions.deleteSchedule(${s.id})" class="text-slate-300 hover:text-rose-500"><i data-lucide="trash-2" size="18"></i></button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
`;

const LabsTab = () => `
  <div class="space-y-8">
    <div class="flex justify-between items-center">
      <h3 class="text-2xl font-black text-slate-900">Agendamento de Laboratórios</h3>
      <button onclick="actions.showLabModal()" class="bg-slate-900 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2">
        <i data-lucide="plus"></i> Novo Agendamento
      </button>
    </div>
    <div class="grid grid-cols-2 gap-8">
      ${['info', 'chem'].map(type => `
        <div class="bg-white p-8 rounded-[2rem] border shadow-sm">
          <h4 class="text-lg font-black mb-6 flex items-center gap-2 text-indigo-600 uppercase tracking-tighter">
            <i data-lucide="${type === 'info' ? 'monitor' : 'beaker'}"></i>
            ${type === 'info' ? 'Informática' : 'Química'}
          </h4>
          <div class="space-y-4">
            ${labBookings.filter(b => b.labId === type).map(b => `
              <div class="p-4 bg-slate-50 rounded-2xl border flex items-center justify-between">
                <div>
                  <p class="font-bold text-sm">${b.teacherName}</p>
                  <p class="text-[10px] text-slate-400 font-bold uppercase">${b.date} • ${b.startTime}</p>
                </div>
              </div>
            `).join('') || '<p class="text-center text-slate-400 font-bold py-10">Nenhum agendamento</p>'}
          </div>
        </div>
      `).join('')}
    </div>
  </div>
`;

const AtestadosTab = () => `
  <div class="space-y-8">
    <h3 class="text-2xl font-black text-slate-900">Atestados Médicos</h3>
    <div class="bg-white rounded-3xl border shadow-sm overflow-hidden">
      <table class="w-full text-left">
        <thead class="bg-slate-50 text-[10px] font-black text-slate-400 uppercase border-b">
          <tr>
            <th class="px-8 py-5">Professor</th>
            <th class="px-8 py-5">Data da Falta</th>
            <th class="px-8 py-5">Motivo</th>
            <th class="px-8 py-5">Status</th>
            <th class="px-8 py-5"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50">
          ${certificates.map(c => `
            <tr>
              <td class="px-8 py-5 font-bold">${c.teacherName}</td>
              <td class="px-8 py-5 font-bold">${c.date}</td>
              <td class="px-8 py-5 text-sm">${c.reason}</td>
              <td class="px-8 py-5">
                <span class="text-[10px] font-black uppercase px-3 py-1 rounded-full ${
                  c.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }">${c.status === 'approved' ? 'Aprovado' : 'Pendente'}</span>
              </td>
              <td class="px-8 py-5 text-right">
                ${c.status === 'pending' ? `<button onclick="actions.approveCert(${c.id})" class="text-indigo-600 font-black text-[10px] uppercase tracking-widest hover:underline">Aprovar e Gerar Aula Vaga</button>` : ''}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  </div>
`;

const RelatoriosTab = () => `
  <h3 class="text-2xl font-black text-slate-900">Relatório de Frequência</h3>
  <div class="bg-white p-10 rounded-[2.5rem] border shadow-sm flex flex-col items-center">
    <!-- Simple Bar Chart Visualization -->
    <div class="flex items-end gap-6 h-64 mb-10">
      <div class="w-20 bg-indigo-500 rounded-t-2xl" style="height: ${stats.total > 0 ? (stats.confirmed / stats.total) * 100 : 0}%"></div>
      <div class="w-20 bg-rose-500 rounded-t-2xl" style="height: ${stats.total > 0 ? (stats.absent / stats.total) * 100 : 0}%"></div>
      <div class="w-20 bg-amber-400 rounded-t-2xl" style="height: ${stats.total > 0 ? (stats.pending / stats.total) * 100 : 0}%"></div>
    </div>
    <div class="grid grid-cols-3 gap-10 text-center uppercase font-black text-xs">
      <div class="text-indigo-600">Presentes: ${stats.confirmed}</div>
      <div class="text-rose-500">Ausentes: ${stats.absent}</div>
      <div class="text-amber-500">Pendentes: ${stats.pending}</div>
    </div>
  </div>
`;

// --- ACTIONS ---
window.actions = {
  showLoginModal: () => $('#login-modal').classList.remove('hidden'),
  hideLoginModal: () => $('#login-modal').classList.add('hidden'),
  showCreateModal: () => {
    $('#create-modal').classList.remove('hidden');
    lucide.createIcons();
  },
  hideCreateModal: () => $('#create-modal').classList.add('hidden'),
  showLabModal: () => {
    document.body.insertAdjacentHTML('beforeend', LabModal());
    $('#lab-modal').classList.remove('hidden');
  },
  hideLabModal: () => {
    $('#lab-modal').remove();
  },
  showCertModal: () => {
    $('#cert-modal').classList.remove('hidden');
  },
  hideCertModal: () => $('#cert-modal').classList.add('hidden'),

  switchTab(tab) {
    currentTab = tab;
    this.init();
  },

  async login() {
    const email = $('#login-email').value;
    if (!email) return alert('Por favor, insira um e-mail');
    
    try {
      user = await api.post('/api/auth/login', { email });
      localStorage.setItem('user', JSON.stringify(user));
      this.init();
    } catch (err) {
      console.error(err);
      alert('Erro ao entrar');
    }
  },

  logout() {
    localStorage.removeItem('user');
    user = null;
    currentTab = 'horarios';
    this.init();
  },

  async init() {
    if (!user) {
      render(LandingView());
    } else {
      await this.refreshData();
      if (user.role === 'admin') {
        render(AdminView());
      } else {
        render(TeacherView());
      }
    }
  },

  async refreshData() {
    if (!user) return;
    if (user.role === 'admin') {
      schedules = await api.get('/api/schedules');
      teachers = await api.get('/api/teachers');
      stats = await api.get('/api/stats');
      labBookings = await api.get('/api/labs/bookings');
      certificates = await api.get('/api/certificates');
    } else {
      schedules = await api.get(`/api/schedules?teacherId=${user.uid}`);
    }
  },

  async refreshSchedules() {
    await this.refreshData();
    this.init();
  },

  async updateStatus(id, status) {
    await api.patch(`/api/schedules/${id}`, { status });
    this.init();
  },

  async createSchedule(e) {
    e.preventDefault();
    const data = {
      subject: $('#form-subject').value,
      date: $('#form-date').value,
      room: $('#form-room').value,
      startTime: $('#form-start').value,
      endTime: $('#form-end').value,
      teacherId: $('#form-teacher').value,
      teacherName: $('#form-teacher').options[$('#form-teacher').selectedIndex].text
    };
    
    await api.post('/api/schedules', data);
    this.hideCreateModal();
    this.init();
  },

  async deleteSchedule(id) {
    if (confirm('Deseja excluir este horário?')) {
      await api.delete(`/api/schedules/${id}`);
      this.init();
    }
  },

  async createLabBooking(e) {
    e.preventDefault();
    const data = {
      labId: $('#lab-type').value,
      teacherId: user.uid,
      teacherName: user.displayName,
      date: $('#lab-date').value,
      startTime: $('#lab-start').value,
      endTime: $('#lab-end').value
    };
    await api.post('/api/labs/bookings', data);
    this.hideLabModal();
    this.init();
  },

  async submitCert(e) {
    e.preventDefault();
    const data = {
      teacherId: user.uid,
      teacherName: user.displayName,
      date: $('#cert-date').value,
      reason: $('#cert-reason').value
    };
    await api.post('/api/certificates', data);
    this.hideCertModal();
    alert('Atestado enviado com sucesso. Aguardando aprovação da direção.');
    this.init();
  },

  async approveCert(id) {
    if (confirm('Deseja aprovar este atestado? Isso converterá automaticamente os horários deste dia em AULA VAGA.')) {
      await api.patch(`/api/certificates/${id}/approve`, {});
      this.init();
    }
  }
};

// Start
actions.init();
