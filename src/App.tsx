import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  CrmData, Lead, PropertyItem, STAGES, Stage, Task, TaskType,
  addDays, buildReport, commissionForLead, emptyData, formatDate, isLeadOpen,
  isLeadOverdue, isLeadStopped, isSeedOnlyData, isTaskOverdue, isTaskToday, leadStoppedDays,
  money, removeSeedData, seedData, todayKey, uid, validateBackup, whatsappUrl,
} from './lib';

type Tab = 'hoje' | 'leads' | 'agenda' | 'imoveis' | 'relatorio' | 'backup';
const STORAGE_KEY = 'corretorpro-crm-v1';
const TASK_TYPES: TaskType[] = ['Retorno', 'Ligação', 'Visita', 'Reunião', 'Documentos', 'Outro'];
const DEMONSTRACAO = new URLSearchParams(window.location.search).get('demonstracao') === '1';

function loadData(): CrmData {
  if (DEMONSTRACAO) return seedData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData();
    const loaded = validateBackup(JSON.parse(raw));
    // aparelho de antes do aviso: só marca como exemplo se ainda forem
    // apenas os registros iniciais, sem nenhum dado próprio cadastrado
    if (loaded.exemplo === undefined && isSeedOnlyData(loaded)) return { ...loaded, exemplo: true };
    return loaded;
  } catch {
    return seedData();
  }
}
function download(name: string, content: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export default function App() {
  const [data, setData] = useState<CrmData>(loadData);
  const [tab, setTab] = useState<Tab>('hoje');
  const [leadSearch, setLeadSearch] = useState('');
  const [leadFilter, setLeadFilter] = useState<'todos' | 'atrasados' | 'parados' | 'abertos'>('todos');
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingProperty, setEditingProperty] = useState<PropertyItem | null>(null);
  const [reportDays, setReportDays] = useState<number | null>(30);
  const [notice, setNotice] = useState('');
  const [exemploOculto, setExemploOculto] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const [iaAberta, setIaAberta] = useState(false);
  const [iaFoco, setIaFoco] = useState<'agora' | 'retornos' | 'comissao' | 'clientes'>('agora');
  const [iaPergunta, setIaPergunta] = useState('');
  const [iaAnalisou, setIaAnalisou] = useState(false);
  const [iaFeitos, setIaFeitos] = useState<Record<string, { texto: string; feito: string }>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const today = todayKey();

  useEffect(() => { if (!DEMONSTRACAO) localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }, [data]);
  useEffect(() => { if (DEMONSTRACAO) document.title = 'ImobPro Corretor Autônomo — Demonstração'; }, []);
  useEffect(() => {
    const handler = (e: Event) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const overdueTasks = data.tasks.filter((t) => isTaskOverdue(t, today));
  const todayTasks = data.tasks.filter((t) => isTaskToday(t, today));
  const overdueLeads = data.leads.filter((l) => isLeadOverdue(l, today));
  const stoppedLeads = data.leads.filter((l) => isLeadStopped(l, today));
  const noNext = data.leads.filter((l) => isLeadOpen(l) && !l.nextAction.trim());
  const report = useMemo(() => buildReport(data, reportDays, today), [data, reportDays, today]);
  const alertCount = overdueTasks.length + todayTasks.length + overdueLeads.length;

  useEffect(() => {
    if (DEMONSTRACAO || data.exemplo) return; // não notificar pendência de dado de exemplo
    if (!('Notification' in window) || Notification.permission !== 'granted' || alertCount === 0) return;
    const key = `corretorpro-notified-${today}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
    const body = `${overdueTasks.length} tarefa(s) atrasada(s) e ${todayTasks.length} para hoje.`;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((reg) => reg.showNotification('ImobPro: pendências de hoje', { body, icon: './icon-192.png' })).catch(() => new Notification('ImobPro', { body }));
    } else new Notification('ImobPro', { body });
  }, [alertCount, overdueTasks.length, todayTasks.length, today, data.exemplo]);

  const leadName = (id: string) => data.leads.find((l) => l.id === id)?.name || 'Sem lead';
  const propertyTitle = (id: string) => data.properties.find((p) => p.id === id)?.title || '';

  function saveLead(lead: Lead) {
    setData((d) => {
      const exists = d.leads.some((l) => l.id === lead.id);
      const old = d.leads.find((l) => l.id === lead.id);
      const history = [...lead.history];
      if (!exists) history.push({ at: new Date().toISOString(), text: 'Lead criado' });
      else if (old && old.stage !== lead.stage) history.push({ at: new Date().toISOString(), text: `Etapa: ${old.stage} → ${lead.stage}` });
      const saved = { ...lead, history, updatedAt: new Date().toISOString() };
      return { ...d, leads: exists ? d.leads.map((l) => l.id === lead.id ? saved : l) : [saved, ...d.leads] };
    });
    setEditingLead(null); setNotice('Lead salvo.');
  }
  function moveLead(lead: Lead, stage: Stage) { saveLead({ ...lead, stage }); }
  function saveTask(task: Task) {
    setData((d) => ({ ...d, tasks: d.tasks.some((t) => t.id === task.id) ? d.tasks.map((t) => t.id === task.id ? task : t) : [task, ...d.tasks] }));
    setEditingTask(null); setNotice('Tarefa salva.');
  }
  function toggleTask(task: Task) {
    saveTask({ ...task, status: task.status === 'pendente' ? 'resolvida' : 'pendente', completedAt: task.status === 'pendente' ? new Date().toISOString() : '' });
  }
  function saveProperty(property: PropertyItem) {
    setData((d) => ({ ...d, properties: d.properties.some((p) => p.id === property.id) ? d.properties.map((p) => p.id === property.id ? property : p) : [property, ...d.properties] }));
    setEditingProperty(null); setNotice('Imóvel salvo.');
  }
  function deleteLead(id: string) { if (confirm('Excluir este lead?')) { setData((d) => ({ ...d, leads: d.leads.filter((l) => l.id !== id), tasks: d.tasks.map((t) => t.leadId === id ? { ...t, leadId: '' } : t) })); setEditingLead(null); setNotice('Lead excluído.'); } }
  function deleteTask(id: string) { if (confirm('Excluir esta tarefa?')) { setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })); setEditingTask(null); setNotice('Tarefa excluída.'); } }
  function deleteProperty(id: string) { if (confirm('Excluir este imóvel?')) { setData((d) => ({ ...d, properties: d.properties.filter((p) => p.id !== id), leads: d.leads.map((l) => l.propertyId === id ? { ...l, propertyId: '' } : l) })); setEditingProperty(null); setNotice('Imóvel excluído.'); } }
  const NAV: [Tab, string, string][] = DEMONSTRACAO
    ? [['hoje', '⌂', 'Hoje'], ['leads', '◎', 'Leads'], ['agenda', '▦', 'Agenda'], ['imoveis', '🏠', 'Imóveis'], ['relatorio', '▥', 'Relatório']]
    : [['hoje', '⌂', 'Hoje'], ['leads', '◎', 'Leads'], ['agenda', '▦', 'Agenda'], ['imoveis', '🏠', 'Imóveis'], ['relatorio', '▥', 'Relatório'], ['backup', '⇩', 'Backup']];
  const newLead = (): Lead => ({ id: uid(), name: '', phone: '', email: '', stage: 'Novo', interest: '', propertyId: '', budget: 0, nextAction: 'Primeiro contato', nextDate: today, notes: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), history: [] });
  const newTask = (leadId = ''): Task => ({ id: uid(), title: '', leadId, type: 'Retorno', date: today, time: '09:00', status: 'pendente', notes: '', createdAt: new Date().toISOString(), completedAt: '' });
  const newProperty = (): PropertyItem => ({ id: uid(), title: '', type: 'Apartamento', neighborhood: '', city: '', price: 0, bedrooms: 2, status: 'Disponível', commissionPercent: 5, notes: '', createdAt: new Date().toISOString() });

  async function enableNotifications() {
    if (!('Notification' in window)) { setNotice('Este navegador não suporta notificações.'); return; }
    const permission = await Notification.requestPermission();
    setNotice(permission === 'granted' ? 'Notificações ativadas neste aparelho.' : 'Notificação não autorizada. Os alertas continuam na tela principal.');
  }
  async function installApp() {
    const prompt = installPrompt as unknown as { prompt: () => Promise<void> } | null;
    if (prompt) await prompt.prompt();
    else setNotice('No celular: menu do navegador → Instalar app/Adicionar à tela inicial. No iPhone/iPad: Safari → Compartilhar → Adicionar à Tela de Início.');
  }
  function exportCsv() {
    const rows = [['Nome', 'Telefone', 'Etapa', 'Interesse', 'Imóvel', 'Orçamento', 'Próxima ação', 'Data', 'Comissão prevista'],
      ...data.leads.map((l) => [l.name, l.phone, l.stage, l.interest, propertyTitle(l.propertyId), l.budget, l.nextAction, l.nextDate, commissionForLead(l, data.properties).value])];
    download('leads-imobpro.csv', '\uFEFF' + rows.map((r) => r.map(csvCell).join(';')).join('\n'), 'text/csv;charset=utf-8');
  }
  async function importBackup(file: File) {
    try {
      const imported = validateBackup(JSON.parse(await file.text()));
      if (!confirm('Substituir os dados atuais pelo backup importado?')) return;
      setData(imported); setNotice('Backup importado com sucesso.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Não foi possível importar.'); }
  }

  const filteredLeads = data.leads.filter((l) => {
    const text = `${l.name} ${l.phone} ${l.interest} ${propertyTitle(l.propertyId)}`.toLowerCase();
    if (leadSearch && !text.includes(leadSearch.toLowerCase())) return false;
    if (leadFilter === 'atrasados') return isLeadOverdue(l, today);
    if (leadFilter === 'parados') return isLeadStopped(l, today);
    if (leadFilter === 'abertos') return isLeadOpen(l);
    return true;
  });

  const agendaGroups: [string, Task[]][] = [
    ['Atrasadas', overdueTasks],
    ['Hoje', todayTasks],
    ['Amanhã', data.tasks.filter((t) => t.status === 'pendente' && t.date === addDays(1))],
    ['Próximos dias', data.tasks.filter((t) => t.status === 'pendente' && t.date > addDays(1))],
    ['Resolvidas recentes', data.tasks.filter((t) => t.status === 'resolvida').slice(0, 20)],
  ];

  const iaNorm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const iaAcoes = [
    ...[...overdueTasks, ...todayTasks].slice(0, 3).map((task) => ({
      id: `tarefa-${task.id}`,
      texto: `${task.title} — ${leadName(task.leadId)} · ${formatDate(task.date)}`,
      botao: 'Executar (modelo)',
      feito: 'Tarefa remarcada para amanhã no modelo.',
      executar: () => saveTask({ ...task, date: addDays(1), status: 'pendente' }),
    })),
    ...stoppedLeads.slice(0, 2).map((lead) => ({
      id: `lead-${lead.id}`,
      texto: `${lead.name} está parado há ${leadStoppedDays(lead, today)} dias — ${lead.nextAction || 'definir próxima ação'}`,
      botao: 'Executar (modelo)',
      feito: 'Retorno criado para amanhã no modelo.',
      executar: () => saveTask({ ...newTask(lead.id), title: lead.nextAction || 'Retomar contato', date: addDays(1) }),
    })),
  ].slice(0, 4);
  function iaResposta() {
    const q = iaNorm(iaPergunta);
    if (!q.trim()) return '';
    const lead = data.leads.find((l) => q.includes(iaNorm(l.name)) || q.includes(iaNorm(l.name.split(' ')[0])));
    if (lead) return `${lead.name} está em ${lead.stage}, procura ${lead.interest || 'imóvel'} com orçamento de ${money(lead.budget)}. Próxima ação: ${lead.nextAction || 'definir retorno'} em ${formatDate(lead.nextDate)}.`;
    if (/comiss|meta|receb/.test(q)) return `No modelo, a comissão prevista é ${money(report.commissionForecast)} e a fechada é ${money(report.commissionClosed)}.`;
    if (/retorn|atras|hoje|prioridade|fazer/.test(q)) {
      const first = iaAcoes[0];
      return first ? `Comece por: ${first.texto}.` : 'Não há pendência vencida ou para hoje nos dados de exemplo.';
    }
    if (/imovel|apartamento|casa/.test(q)) return `O modelo tem ${data.properties.length} imóveis cadastrados. ${data.properties[0] ? `O primeiro é ${data.properties[0].title}, por ${money(data.properties[0].price)}.` : ''}`;
    if (/data|dia e hoje|que dia/.test(q)) return `Hoje é ${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`;
    return 'Nesta demonstração, respondo com os dados de exemplo da sua carteira. No plano individual pago, a Analisar IA PRO responde também sobre mercado imobiliário, taxas com fonte e data, rotas, textos, contas e curiosidades — sem inventar dado da sua carteira.';
  }
  const iaPrimeiroLead = [...overdueLeads, ...stoppedLeads][0] || data.leads.find((l) => isLeadOpen(l));
  const iaTextoFinal = iaPrimeiroLead ? `Olá ${iaPrimeiroLead.name.split(' ')[0]}, tudo bem? Passando para retomarmos a conversa sobre ${iaPrimeiroLead.interest || 'o imóvel que você procura'}. Posso te mostrar as opções que separei?` : '';

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><div className="brand-check" aria-hidden="true">✓</div><div className="brand-copy"><strong>{DEMONSTRACAO ? 'ImobPro Corretor Autônomo' : 'ImobPro'}</strong><span>{DEMONSTRACAO ? 'demonstração · Tá Conferido' : 'do Corretor · Tá Conferido'}<span className="tcp-pro">Pro</span><span className="tcp-check" aria-hidden="true">✓</span></span></div></div>
        <nav className="side-nav" aria-label="Principal">
          {NAV.map(([key, icon, label]) => (
            <button key={key} className={tab === key ? 'navbtn active' : 'navbtn'} onClick={() => setTab(key)}><span className="ico" aria-hidden="true">{icon}</span>{label}{key === 'hoje' && alertCount > 0 && <b className="badge">{alertCount}</b>}</button>
          ))}
        </nav>
        <div className="side-actions">
          <button className="primary" onClick={() => setEditingLead(newLead())}>+ Novo lead</button>
          {!DEMONSTRACAO && <><button className="ghost" onClick={installApp}>Instalar app</button><button className="ghost" onClick={enableNotifications}>Notificações</button></>}
        </div>
        <div className="sidefoot">{DEMONSTRACAO ? <>Demonstração com dados de exemplo.<br />Sem login e sem senha.</> : <>Grátis, sem cadastro.<br />Dados só neste aparelho — faça backup antes de trocar de celular.</>}</div>
      </aside>
      <div className="content">
      <header className="mobile-topbar">
        <div className="brand"><div className="brand-check" aria-hidden="true">✓</div><div className="brand-copy"><strong>{DEMONSTRACAO ? 'ImobPro Corretor Autônomo' : 'ImobPro'}</strong><span>{DEMONSTRACAO ? 'demonstração · Tá Conferido' : 'do Corretor · Tá Conferido'}<span className="tcp-pro">Pro</span><span className="tcp-check" aria-hidden="true">✓</span></span></div></div>
        <button className="primary" onClick={() => setEditingLead(newLead())}>+ Lead</button>
      </header>

      {DEMONSTRACAO ? (
        <div className="exemplo-banner" role="note">
          <div>
            <strong>Demonstração — ImobPro Corretor Autônomo.</strong>
            <p>Dados de exemplo, sem login e sem senha. Pode testar à vontade: nada fica salvo. O plano individual está em preparação, com login próprio, dados na nuvem e Analisar IA PRO.</p>
          </div>
        </div>
      ) : data.exemplo && !exemploOculto && (
        <div className="exemplo-banner" role="note">
          <div>
            <strong>👋 Primeiro acesso: estes clientes são de exemplo.</strong>
            <p>Os leads, imóveis e tarefas que você está vendo — inclusive os “atrasados” — são só para conhecer a ferramenta, não são seus. Apague os exemplos para começar com os seus dados, ou exclua um a um no botão <b>Excluir</b>.</p>
          </div>
          <div className="exemplo-acts">
            <button className="primary" onClick={() => { if (confirm('Apagar os dados de exemplo e começar com os seus? Dados que você já cadastrou não são apagados.')) { setData((d) => removeSeedData(d)); setNotice('Exemplos apagados. Cadastre seu primeiro lead em “+ Novo lead”.'); } }}>Apagar exemplos e começar</button>
            <button onClick={() => setExemploOculto(true)}>Entendi, manter por enquanto</button>
          </div>
        </div>
      )}
      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Fechar">×</button></div>}
      {alertCount > 0 && tab !== 'hoje' && <button className="alert-strip" onClick={() => setTab('hoje')}>⚠ {overdueTasks.length} atrasada(s) · {todayTasks.length} para hoje · ver pendências</button>}

      <main>
        {tab === 'hoje' && (
          <section>
            <div className="section-head"><div><h1>O que ficou para trás?</h1><p className="subtitle">Alertas do dia, retornos vencidos e leads parados em um só lugar.</p></div></div>
            <div className="kpis">
              <button className="kpi kpi-red" onClick={() => setTab('agenda')}><span>Retornos atrasados</span><strong className="danger">{overdueTasks.length}</strong><small>precisam de você hoje</small></button>
              <button className="kpi kpi-amber" onClick={() => { setLeadFilter('parados'); setTab('leads'); }}><span>Leads parados</span><strong>{stoppedLeads.length}</strong><small>3+ dias sem mexer</small></button>
              <button className="kpi kpi-blue" onClick={() => { setLeadFilter('abertos'); setTab('leads'); }}><span>Leads ativos</span><strong>{data.leads.filter((l) => isLeadOpen(l)).length}</strong><small>no funil agora</small></button>
              <button className="kpi kpi-green" onClick={() => setTab('relatorio')}><span>Comissão prevista</span><strong>{money(report.commissionForecast)}</strong><small>em proposta e negociação</small></button>
            </div>
            <div className="grid two">
              <div className="card">
                <div className="card-head"><h2>Agenda de hoje</h2><button onClick={() => setEditingTask(newTask())}>+ Tarefa</button></div>
                {[...overdueTasks, ...todayTasks].length === 0 && <p className="empty">Nada atrasado ou vencendo hoje. Bom trabalho.</p>}
                {[...overdueTasks, ...todayTasks].map((task) => <TaskRow key={task.id} task={task} leadName={leadName(task.leadId)} today={today} onToggle={() => toggleTask(task)} onEdit={() => setEditingTask(task)} onDelete={() => deleteTask(task.id)} />)}
              </div>
              <div className="card">
                <div className="card-head"><h2>Leads que pedem atenção</h2><button onClick={() => setTab('leads')}>Ver todos</button></div>
                {[...overdueLeads, ...stoppedLeads.filter((l) => !overdueLeads.includes(l)), ...noNext].slice(0, 8).map((lead) => (
                  <div className="attention" key={lead.id}>
                    <div className="attention-main"><span><strong>{lead.name}</strong><small>{lead.stage} · {lead.nextAction || 'sem próxima ação'} · {formatDate(lead.nextDate)}</small></span>
                    <b>{isLeadOverdue(lead, today) ? 'Atrasado' : `${leadStoppedDays(lead, today)}d parado`}</b></div>
                    <div className="acts">
                      {lead.phone && <a className="mini wa" href={whatsappUrl(lead, data.brokerName)} target="_blank" rel="noreferrer">WhatsApp</a>}
                      <button className="mini" onClick={() => setEditingLead(lead)}>Editar</button>
                      <button className="mini red" onClick={() => deleteLead(lead.id)}>Excluir</button>
                    </div>
                  </div>
                ))}
                {overdueLeads.length + stoppedLeads.length + noNext.length === 0 && <p className="empty">Nenhum lead parado ou sem próxima ação.</p>}
              </div>
            </div>
          </section>
        )}

        {tab === 'leads' && (
          <section>
            <div className="section-head"><div><h1>Leads</h1><p className="subtitle">Funil do primeiro contato ao fechamento.</p></div><button className="primary" onClick={() => setEditingLead(newLead())}>+ Novo lead</button></div>
            <div className="filters">
              <input placeholder="Buscar nome, telefone, interesse ou imóvel" value={leadSearch} onChange={(e) => setLeadSearch(e.target.value)} />
              {(['todos', 'abertos', 'atrasados', 'parados'] as const).map((f) => <button key={f} className={leadFilter === f ? 'chip active' : 'chip'} onClick={() => setLeadFilter(f)}>{f}</button>)}
            </div>
            <div className="kanban">
              {STAGES.map((stage) => (
                <div className="column" key={stage} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const lead = data.leads.find((l) => l.id === e.dataTransfer.getData('text/plain')); if (lead) moveLead(lead, stage); }}>
                  <h3>{stage}<span>{filteredLeads.filter((l) => l.stage === stage).length}</span></h3>
                  {filteredLeads.filter((l) => l.stage === stage).map((lead) => (
                    <article className={`lead-card ${isLeadOverdue(lead, today) ? 'overdue' : ''}`} key={lead.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', lead.id)}>
                      <button className="lead-main" onClick={() => setEditingLead(lead)}><strong>{lead.name}</strong><span>{lead.interest || propertyTitle(lead.propertyId) || 'Interesse não informado'}</span><small>{lead.nextAction || 'Sem próxima ação'} · {formatDate(lead.nextDate)}</small><small>{money(lead.budget)} · comissão {money(commissionForLead(lead, data.properties).value)}</small></button>
                      <div className="lead-actions">
                        <a className="mini wa" href={whatsappUrl(lead, data.brokerName)} target="_blank" rel="noreferrer">WhatsApp</a>
                        {lead.stage !== 'Fechado' && lead.stage !== 'Perdido' && <button className="mini green" onClick={() => moveLead(lead, STAGES[STAGES.indexOf(lead.stage) + 1])}>Avançar → {STAGES[STAGES.indexOf(lead.stage) + 1]}</button>}
                        <button className="mini" onClick={() => setEditingTask(newTask(lead.id))}>Agendar</button>
                        <button className="mini" onClick={() => setEditingLead(lead)}>Editar</button>
                        <button className="mini red" onClick={() => deleteLead(lead.id)}>Excluir</button>
                        <select aria-label={`Mover ${lead.name}`} value={lead.stage} onChange={(e) => moveLead(lead, e.target.value as Stage)}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
                      </div>
                    </article>
                  ))}
                </div>
              ))}
            </div>
            <p className="hint">No computador, arraste o cartão entre etapas. No celular, use o seletor dentro do cartão.</p>
          </section>
        )}

        {tab === 'agenda' && (
          <section>
            <div className="section-head"><div><h1>Agenda</h1><p className="subtitle">Retornos, visitas e compromissos.</p></div><button className="primary" onClick={() => setEditingTask(newTask())}>+ Nova tarefa</button></div>
            <div className="grid two">
              {agendaGroups.map(([title, tasks]) => (
                <div className="card" key={title}><h2>{title} <span className="count">{tasks.length}</span></h2>
                  {tasks.length === 0 && <p className="empty">Nada aqui.</p>}
                  {tasks.map((task) => <TaskRow key={task.id} task={task} leadName={leadName(task.leadId)} today={today} onToggle={() => toggleTask(task)} onEdit={() => setEditingTask(task)} onDelete={() => deleteTask(task.id)} />)}
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'imoveis' && (
          <section>
            <div className="section-head"><div><h1>Imóveis</h1><p className="subtitle">Sua carteira, com a comissão estimada de cada um.</p></div><button className="primary" onClick={() => setEditingProperty(newProperty())}>+ Novo imóvel</button></div>
            <div className="property-grid">
              {data.properties.map((property, index) => (
                <article className="card property" key={property.id}>
                  <div className={`property-photo photo-${index % 3}`} aria-hidden="true">🏠<span className={property.status === 'Disponível' ? 'pill green' : 'pill amber'}>{property.status}</span></div>
                  <div className="property-body">
                  <div className="property-top"><span>{property.type}</span></div>
                  <h2>{property.title}</h2><p>{property.neighborhood} · {property.city} · {property.bedrooms} quarto(s)</p>
                  <strong className="price">{money(property.price)}</strong>
                  <p>Comissão {property.commissionPercent}% = {money(property.price * property.commissionPercent / 100)}</p>
                  <p>{data.leads.filter((l) => l.propertyId === property.id).length} lead(s) vinculado(s)</p>
                  {property.notes && <p className="muted">{property.notes}</p>}
                  <div className="acts"><button className="mini" onClick={() => setEditingProperty(property)}>Editar</button><button className="mini red" onClick={() => deleteProperty(property.id)}>Excluir</button></div>
                  </div>
                </article>
              ))}
            </div>
            {data.properties.length === 0 && <p className="empty card">Nenhum imóvel cadastrado.</p>}
          </section>
        )}

        {tab === 'relatorio' && (
          <section className="report">
            <div className="section-head"><div><h1>Relatório</h1><p className="subtitle">Suas comissões e o funil em números. Derivado dos leads e tarefas — para corrigir um número, edite na origem.</p></div>
              <div className="actions"><button onClick={exportCsv}>CSV de leads</button><button className="primary" onClick={() => window.print()}>Imprimir / PDF</button></div>
            </div>
            <div className="filters">{[7, 30, 90].map((d) => <button key={d} className={reportDays === d ? 'chip active' : 'chip'} onClick={() => setReportDays(d)}>{d} dias</button>)}<button className={reportDays === null ? 'chip active' : 'chip'} onClick={() => setReportDays(null)}>Tudo</button></div>
            <div className="kpis">
              <div className="kpi kpi-green"><span>Resolvidas</span><strong>{report.resolved.length}</strong><small>tarefas no período</small></div>
              <div className="kpi kpi-amber"><span>Pendentes</span><strong>{report.pending.length}</strong><small>{report.overdue.length} atrasada(s)</small></div>
              <div className="kpi kpi-blue"><span>Conversão</span><strong>{report.conversion.toFixed(1)}%</strong><small>{report.closed.length} fechado(s)</small></div>
              <div className="kpi kpi-green"><span>Comissão fechada</span><strong>{money(report.commissionClosed)}</strong><small>prevista {money(report.commissionForecast)}</small></div>
            </div>
            <div className="grid two">
              <div className="card"><h2>Leads por etapa</h2>{STAGES.map((stage) => <div className="bar-row" key={stage}><span>{stage}</span><div><i style={{ width: `${data.leads.length ? report.byStage[stage] / data.leads.length * 100 : 0}%` }} /></div><b>{report.byStage[stage]}</b></div>)}</div>
              <div className="card"><h2>Ainda ficou pendente</h2>{report.pending.length === 0 && <p className="empty">Nenhuma pendência no período.</p>}{report.pending.map((task) => <TaskRow key={task.id} task={task} leadName={leadName(task.leadId)} today={today} onToggle={() => toggleTask(task)} onEdit={() => setEditingTask(task)} onDelete={() => deleteTask(task.id)} />)}</div>
              <div className="card"><h2>Já foi resolvido</h2>{report.resolved.length === 0 && <p className="empty">Nenhuma tarefa resolvida no período.</p>}{report.resolved.map((task) => <TaskRow key={task.id} task={task} leadName={leadName(task.leadId)} today={today} onToggle={() => toggleTask(task)} onEdit={() => setEditingTask(task)} onDelete={() => deleteTask(task.id)} />)}</div>
              <div className="card"><h2>Comissões</h2>
                {[...report.closed, ...report.negotiating].map((lead) => { const c = commissionForLead(lead, data.properties); return <div className="line" key={lead.id}><span><strong>{lead.name}</strong><small>{lead.stage} · {propertyTitle(lead.propertyId) || lead.interest}</small></span><span className="line-end"><b>{money(c.value)}</b><button className="mini" onClick={() => setEditingLead(lead)}>Editar lead</button></span></div>; })}
                {report.closed.length + report.negotiating.length === 0 && <p className="empty">Sem venda fechada ou negociação.</p>}
              </div>
            </div>
          </section>
        )}

        {!DEMONSTRACAO && tab === 'backup' && (
          <section>
            <div className="section-head"><div><h1>Backup e instalação</h1><p className="subtitle">Grátis, sem cadastro.</p></div></div>
            <div className="alertbar" role="note"><span aria-hidden="true">⚠</span><p><strong>Dados só neste aparelho, sem login e sem nuvem.</strong> Faça o backup antes de trocar de celular ou limpar o navegador — sem ele, os dados não voltam.</p></div>
            <div className="grid two">
              <div className="card"><h2>Seu nome na mensagem</h2><label>Nome do corretor<input value={data.brokerName} onChange={(e) => setData({ ...data, brokerName: e.target.value })} placeholder="Ex.: Francisco Leite" /></label><p className="muted">Aparece no final da mensagem pronta do WhatsApp.</p></div>
              <div className="card"><h2>Backup</h2><p>Os dados ficam salvos neste navegador/aparelho. Exporte o backup com frequência e antes de trocar de celular.</p>
                <div className="actions"><button className="primary" onClick={() => download(`backup-imobpro-${today}.json`, JSON.stringify(data, null, 2))}>Exportar backup</button><button onClick={() => fileRef.current?.click()}>Importar backup</button><button onClick={exportCsv}>Exportar leads CSV</button></div>
                <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importBackup(e.target.files[0])} />
              </div>
              <div className="card"><h2>Instalar como aplicativo</h2><ol><li><b>Android celular/tablet:</b> Chrome → três pontos → Instalar app.</li><li><b>iPhone/iPad:</b> Safari → Compartilhar → Adicionar à Tela de Início.</li><li><b>Computador:</b> Chrome/Edge → ícone de instalar na barra de endereço.</li></ol><button className="primary" onClick={installApp}>Instalar agora</button></div>
              <div className="card danger-card"><h2>Começar do zero</h2><p>Apaga os exemplos e todos os dados deste aparelho. Exporte o backup antes.</p>
                <div className="actions"><button onClick={() => { if (confirm('Restaurar dados de exemplo?')) setData(seedData()); }}>Restaurar exemplos</button><button className="danger-btn" onClick={() => { if (confirm('Apagar todos os dados deste aparelho?')) setData({ ...emptyData(), brokerName: data.brokerName }); }}>Apagar tudo</button></div>
              </div>
            </div>
          </section>
        )}
      </main>
      </div>

      {DEMONSTRACAO && (
        <button type="button" className="tcp-ia-botao" aria-label="Abrir Analisar IA PRO de demonstração" onClick={() => setIaAberta(true)}>
          <span className="tcp-ia-spark">✦</span> Analisar IA PRO{alertCount > 0 && <span className="tcp-ia-badge">{alertCount}</span>}
        </button>
      )}
      {DEMONSTRACAO && iaAberta && (
        <div className="tcp-ia-fundo" onClick={(e) => { if (e.target === e.currentTarget) setIaAberta(false); }}>
          <div className="tcp-ia-painel" role="dialog" aria-modal="true" aria-label="Analisar IA PRO de demonstração">
            <div className="tcp-ia-cabecalho">
              <div className="tcp-ia-marca"><span className="tcp-ia-icone">✦</span><div><h3>Analisar IA PRO</h3><span className="tcp-ia-assinatura">ImobPro Corretor Autônomo · Tá Conferido<span className="tcp-ia-pro">Pro</span><span className="tcp-ia-check">✓</span></span></div></div>
              <button className="tcp-ia-fechar" onClick={() => setIaAberta(false)}>Fechar</button>
            </div>
            <p className="tcp-ia-intro">Veja como a IA organiza sua carteira, aponta a prioridade e prepara a ação para você aprovar.</p>
            <p className="tcp-ia-planos">No plano individual pago, a <strong>Analisar IA PRO completa já vem incluída</strong>, com login próprio e dados na nuvem.</p>
            <div className="tcp-ia-focos" role="group" aria-label="Foco da análise">
              {([['agora', 'O que fazer agora'], ['retornos', 'Retornos'], ['comissao', 'Comissão'], ['clientes', 'Clientes']] as const).map(([value, label]) => (
                <button key={value} className={iaFoco === value ? 'tcp-ia-foco ativo' : 'tcp-ia-foco'} onClick={() => setIaFoco(value)}>{label}</button>
              ))}
            </div>
            <div className="tcp-ia-pergunta">
              <label className="tcp-ia-label" htmlFor="iaPergunta">Pergunte qualquer coisa (opcional)</label>
              <input id="iaPergunta" type="text" value={iaPergunta} onChange={(e) => setIaPergunta(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') setIaAnalisou(true); }} placeholder="Ex.: quem devo retornar primeiro? Quanto tenho de comissão?" />
              <p className="tcp-ia-pergunta-dica">Na demonstração, a resposta usa os dados de exemplo. No plano pago, ela responde também mercado, taxa, rota, texto e curiosidade.</p>
            </div>
            <div className="tcp-ia-botoes"><button className="tcp-ia-analisar" onClick={() => setIaAnalisou(true)}><span className="tcp-ia-spark">✦</span> Analisar IA PRO</button></div>
            {iaAnalisou && (
              <div className="tcp-ia-resultado">
                <div className="tcp-ia-exemplo"><strong>Demonstração</strong> — somente com informações do modelo. No plano individual pago, a Analisar IA PRO analisa sua carteira real e executa com a sua autorização.</div>
                {iaResposta() && <div className="tcp-ia-cards"><div className="tcp-ia-card pergunta-pro"><h4>Resposta</h4><p className="tcp-ia-resposta">{iaResposta()}</p></div></div>}
                <div className="tcp-ia-cards">
                  <div className="tcp-ia-card destaque"><h4>Resumo do modelo</h4><p>{data.leads.filter((l) => isLeadOpen(l)).length} leads ativos, {alertCount} alertas e {money(report.commissionForecast)} de comissão prevista. {iaAcoes[0] ? `A prioridade agora é: ${iaAcoes[0].texto}.` : 'Nada vencido agora.'}</p></div>
                  {iaFoco !== 'comissao' && (
                    <div className="tcp-ia-card acao"><h4>{iaFoco === 'clientes' ? 'Clientes para mexer' : 'O que fazer agora'}</h4>
                      {(iaAcoes.length > 0 || Object.keys(iaFeitos).length > 0) ? (
                        <ul className="tcp-ia-acoes">
                          {Object.values(iaFeitos).map((a) => <li key={a.texto}><span className="tcp-ia-acao-texto">{a.texto}</span><button className="tcp-ia-executar feito" disabled>✓ Feito</button><span className="tcp-ia-acao-feito">✓ {a.feito}</span></li>)}
                          {iaAcoes.filter((a) => !iaFeitos[a.id]).map((a) => (
                            <li key={a.id}><span className="tcp-ia-acao-texto">{a.texto}</span><button className="tcp-ia-executar" onClick={() => { a.executar(); setIaFeitos((old) => ({ ...old, [a.id]: { texto: a.texto, feito: a.feito } })); }}>{a.botao}</button></li>
                          ))}
                        </ul>
                      ) : <p>Nenhuma pendência no modelo agora.</p>}
                      <p className="tcp-ia-acoes-nota">Executar age só nesta demonstração. A IA nunca envia mensagem sozinha e nunca apaga dados.</p>
                    </div>
                  )}
                  {iaFoco !== 'retornos' && <div className="tcp-ia-card"><h4>Comissão</h4><p>Prevista no modelo: <strong>{money(report.commissionForecast)}</strong>. Fechada: <strong>{money(report.commissionClosed)}</strong>.</p></div>}
                  {iaPrimeiroLead && iaFoco !== 'comissao' && (
                    <div className="tcp-ia-card"><h4>Texto pronto para {iaPrimeiroLead.name}</h4><p>{iaTextoFinal}</p>
                      <div className="tcp-ia-texto-botoes">
                        <button className="tcp-ia-copiar" onClick={async () => { try { await navigator.clipboard.writeText(iaTextoFinal); setNotice('Texto copiado.'); } catch { setNotice('Não consegui copiar neste aparelho.'); } }}>Copiar texto</button>
                        {iaPrimeiroLead.phone && <a className="tcp-ia-whatsapp" href={`https://wa.me/55${iaPrimeiroLead.phone.replace(/\D/g, '')}?text=${encodeURIComponent(iaTextoFinal)}`} target="_blank" rel="noreferrer">Abrir WhatsApp</a>}
                      </div>
                      <p className="tcp-ia-texto-nota">Você confere e envia um a um. Nada é enviado sozinho.</p>
                    </div>
                  )}
                </div>
                <span className="tcp-ia-selo">Demonstração — somente com informações do modelo</span>
              </div>
            )}
          </div>
        </div>
      )}

      <nav className="bottom-nav" aria-label="Principal">
        {NAV.map(([key, icon, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}><span className="ico" aria-hidden="true">{icon}</span>{label}{key === 'hoje' && alertCount > 0 && <b className="badge">{alertCount}</b>}</button>
        ))}
      </nav>

      {editingLead && <LeadForm lead={editingLead} properties={data.properties} onClose={() => setEditingLead(null)} onSave={saveLead} onDelete={deleteLead} onSchedule={(lead) => { setEditingLead(null); setEditingTask(newTask(lead.id)); }} brokerName={data.brokerName} />}
      {editingTask && <TaskForm task={editingTask} leads={data.leads} onClose={() => setEditingTask(null)} onSave={saveTask} onDelete={deleteTask} />}
      {editingProperty && <PropertyForm property={editingProperty} onClose={() => setEditingProperty(null)} onSave={saveProperty} onDelete={deleteProperty} />}
    </div>
  );
}

function TaskRow({ task, leadName, today, onToggle, onEdit, onDelete }: { task: Task; leadName: string; today: string; onToggle: () => void; onEdit: () => void; onDelete: () => void }) {
  const overdue = isTaskOverdue(task, today);
  return <div className={`task ${overdue ? 'overdue' : ''} ${task.status === 'resolvida' ? 'done' : ''}`}>
    <div className="task-top">
      <button className={task.status === 'resolvida' ? 'mini green' : 'mini'} onClick={onToggle}>{task.status === 'resolvida' ? '✓ Feita' : 'Concluir'}</button>
      <div className="task-main"><strong>{task.title}</strong><span>{task.type} · {leadName} · {formatDate(task.date)} {task.time}{overdue && <b> · atrasada</b>}</span></div>
    </div>
    <div className="acts">
      <button className="mini" onClick={onEdit}>Editar</button>
      <button className="mini red" onClick={onDelete}>Excluir</button>
    </div>
  </div>;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" onMouseDown={(e) => e.stopPropagation()}><div className="card-head"><h2>{title}</h2><button onClick={onClose} aria-label="Fechar">×</button></div>{children}</div></div>;
}
function LeadForm({ lead, properties, onClose, onSave, onDelete, onSchedule, brokerName }: { lead: Lead; properties: PropertyItem[]; onClose: () => void; onSave: (l: Lead) => void; onDelete: (id: string) => void; onSchedule: (l: Lead) => void; brokerName: string }) {
  const [form, setForm] = useState(lead);
  const set = (key: keyof Lead, value: string | number) => setForm({ ...form, [key]: value });
  const submit = (e: FormEvent) => { e.preventDefault(); onSave(form); };
  return <Modal title={lead.name ? lead.name : 'Novo lead'} onClose={onClose}><form onSubmit={submit} className="form">
    <label>Nome*<input required value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
    <div className="form-grid"><label>WhatsApp<input inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="11 99999-9999" /></label><label>E-mail<input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></label></div>
    <div className="form-grid"><label>Etapa<select value={form.stage} onChange={(e) => set('stage', e.target.value)}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></label><label>Orçamento (R$)<input type="number" min="0" step="1000" value={form.budget || ''} onChange={(e) => set('budget', Number(e.target.value))} /></label></div>
    <label>Interesse<input value={form.interest} onChange={(e) => set('interest', e.target.value)} placeholder="Ex.: apartamento 3 quartos até R$ 650 mil" /></label>
    <label>Imóvel vinculado<select value={form.propertyId} onChange={(e) => set('propertyId', e.target.value)}><option value="">Nenhum</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.title} — {money(p.price)}</option>)}</select></label>
    <div className="form-grid"><label>Próxima ação<input value={form.nextAction} onChange={(e) => set('nextAction', e.target.value)} placeholder="Ex.: confirmar visita" /></label><label>Data<input type="date" value={form.nextDate} onChange={(e) => set('nextDate', e.target.value)} /></label></div>
    <label>Observações<textarea rows={3} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></label>
    {form.history.length > 0 && <div className="history"><strong>Histórico</strong>{[...form.history].reverse().slice(0, 6).map((h, i) => <span key={i}>{new Date(h.at).toLocaleDateString('pt-BR')} · {h.text}</span>)}</div>}
    <div className="form-actions">{form.phone && <a className="button whatsapp" href={whatsappUrl(form, brokerName)} target="_blank" rel="noreferrer">WhatsApp</a>}<button type="button" onClick={() => onSchedule(form)}>Agendar</button><button type="button" className="danger-btn" onClick={() => onDelete(form.id)}>Excluir</button><button className="primary">Salvar lead</button></div>
  </form></Modal>;
}
function TaskForm({ task, leads, onClose, onSave, onDelete }: { task: Task; leads: Lead[]; onClose: () => void; onSave: (t: Task) => void; onDelete: (id: string) => void }) {
  const [form, setForm] = useState(task);
  const set = (key: keyof Task, value: string) => setForm({ ...form, [key]: value });
  return <Modal title={task.title ? 'Editar tarefa' : 'Nova tarefa'} onClose={onClose}><form className="form" onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
    <label>Título*<input required value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Ex.: confirmar visita" /></label>
    <div className="form-grid"><label>Tipo<select value={form.type} onChange={(e) => set('type', e.target.value)}>{TASK_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label><label>Lead<select value={form.leadId} onChange={(e) => set('leadId', e.target.value)}><option value="">Sem lead</option>{leads.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label></div>
    <div className="form-grid"><label>Data<input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} /></label><label>Hora<input type="time" value={form.time} onChange={(e) => set('time', e.target.value)} /></label></div>
    <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Task['status'], completedAt: e.target.value === 'resolvida' ? new Date().toISOString() : '' })}><option value="pendente">Pendente</option><option value="resolvida">Resolvida</option></select></label>
    <label>Observações<textarea rows={3} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></label>
    <div className="form-actions"><button type="button" className="danger-btn" onClick={() => onDelete(form.id)}>Excluir</button><button className="primary">Salvar tarefa</button></div>
  </form></Modal>;
}
function PropertyForm({ property, onClose, onSave, onDelete }: { property: PropertyItem; onClose: () => void; onSave: (p: PropertyItem) => void; onDelete: (id: string) => void }) {
  const [form, setForm] = useState(property);
  const set = (key: keyof PropertyItem, value: string | number) => setForm({ ...form, [key]: value });
  return <Modal title={property.title ? 'Editar imóvel' : 'Novo imóvel'} onClose={onClose}><form className="form" onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
    <label>Título*<input required value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Ex.: Apartamento 3 quartos — Vila Arens" /></label>
    <div className="form-grid"><label>Tipo<input value={form.type} onChange={(e) => set('type', e.target.value)} /></label><label>Status<select value={form.status} onChange={(e) => set('status', e.target.value)}>{['Disponível', 'Reservado', 'Vendido', 'Pausado'].map((s) => <option key={s}>{s}</option>)}</select></label></div>
    <div className="form-grid"><label>Bairro<input value={form.neighborhood} onChange={(e) => set('neighborhood', e.target.value)} /></label><label>Cidade<input value={form.city} onChange={(e) => set('city', e.target.value)} /></label></div>
    <div className="form-grid"><label>Preço (R$)<input type="number" min="0" step="1000" value={form.price || ''} onChange={(e) => set('price', Number(e.target.value))} /></label><label>Quartos<input type="number" min="0" value={form.bedrooms} onChange={(e) => set('bedrooms', Number(e.target.value))} /></label></div>
    <label>Comissão (%)<input type="number" min="0" max="20" step="0.1" value={form.commissionPercent} onChange={(e) => set('commissionPercent', Number(e.target.value))} /></label>
    <p className="muted">Comissão estimada: <strong>{money(form.price * form.commissionPercent / 100)}</strong></p>
    <label>Observações<textarea rows={3} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></label>
    <div className="form-actions"><button type="button" className="danger-btn" onClick={() => onDelete(form.id)}>Excluir</button><button className="primary">Salvar imóvel</button></div>
  </form></Modal>;
}
