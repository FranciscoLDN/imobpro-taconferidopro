export const STAGES = ['Novo', 'Contato', 'Visita', 'Proposta', 'Negociação', 'Fechado', 'Perdido'] as const;
export type Stage = (typeof STAGES)[number];
export type TaskType = 'Retorno' | 'Ligação' | 'Visita' | 'Reunião' | 'Documentos' | 'Outro';

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  stage: Stage;
  interest: string;
  propertyId: string;
  budget: number;
  nextAction: string;
  nextDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  history: { at: string; text: string }[];
}
export interface Task {
  id: string;
  title: string;
  leadId: string;
  type: TaskType;
  date: string;
  time: string;
  status: 'pendente' | 'resolvida';
  notes: string;
  createdAt: string;
  completedAt: string;
}
export interface PropertyItem {
  id: string;
  title: string;
  type: string;
  neighborhood: string;
  city: string;
  price: number;
  bedrooms: number;
  status: 'Disponível' | 'Reservado' | 'Vendido' | 'Pausado';
  commissionPercent: number;
  notes: string;
  createdAt: string;
}
export interface CrmData {
  version: 1;
  brokerName: string;
  leads: Lead[];
  tasks: Task[];
  properties: PropertyItem[];
  /** true enquanto os registros iniciais de exemplo ainda estão no aparelho */
  exemplo?: boolean;
}

/** ids fixos dos registros de exemplo do primeiro acesso */
export const SEED_IDS = new Set([
  'lead-1', 'lead-2', 'lead-3', 'lead-4', 'lead-5',
  'tarefa-1', 'tarefa-2', 'tarefa-3', 'tarefa-4', 'tarefa-5',
  'imovel-1', 'imovel-2', 'imovel-3',
]);

/**
 * Dados antigos (sem a marca `exemplo`) só contam como exemplo quando
 * TODOS os registros são os iniciais — quem já cadastrou os próprios
 * dados nunca vê o aviso nem corre risco de apagar nada seu.
 */
export function isSeedOnlyData(data: CrmData): boolean {
  const ids = [...data.leads, ...data.tasks, ...data.properties].map((r) => r.id);
  return ids.length > 0 && ids.every((id) => SEED_IDS.has(id));
}

/** Remove só os registros de exemplo, preservando qualquer dado próprio. */
export function removeSeedData(data: CrmData): CrmData {
  const leads = data.leads.filter((l) => !SEED_IDS.has(l.id));
  const properties = data.properties.filter((p) => !SEED_IDS.has(p.id));
  const leadIds = new Set(leads.map((l) => l.id));
  return {
    ...data,
    exemplo: false,
    leads: leads.map((l) => (properties.some((p) => p.id === l.propertyId) ? l : { ...l, propertyId: '' })),
    tasks: data.tasks
      .filter((t) => !SEED_IDS.has(t.id))
      .map((t) => (t.leadId && leadIds.has(t.leadId) ? t : { ...t, leadId: '' })),
    properties,
  };
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const todayKey = (d = new Date()) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return x.toISOString().slice(0, 10);
};
export const addDays = (days: number, base = new Date()) => {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return todayKey(d);
};
export const parseDate = (key: string) => new Date(`${key}T12:00:00`);
export const daysBetween = (fromKey: string, toKey = todayKey()) =>
  Math.round((parseDate(toKey).getTime() - parseDate(fromKey).getTime()) / 86400000);
export const formatDate = (key: string) => (key ? parseDate(key).toLocaleDateString('pt-BR') : 'Sem data');
export const money = (v: number) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const onlyDigits = (v: string) => v.replace(/\D/g, '');

export function whatsappUrl(lead: Pick<Lead, 'name' | 'phone' | 'stage' | 'interest'>, brokerName = '') {
  let phone = onlyDigits(lead.phone);
  if (phone && !phone.startsWith('55')) phone = `55${phone}`;
  const first = lead.name.trim().split(' ')[0] || 'tudo bem';
  const templates: Record<Stage, string> = {
    Novo: `Olá, ${first}! Recebi seu interesse${lead.interest ? ` em ${lead.interest}` : ''}. Posso te passar as opções e entender o que você procura?`,
    Contato: `Olá, ${first}! Passando para dar sequência ao seu atendimento. Qual melhor horário para conversarmos hoje?`,
    Visita: `Olá, ${first}! Confirmando nossa visita. Se precisar remarcar, me avise por aqui.`,
    Proposta: `Olá, ${first}! Conseguiu avaliar a proposta? Posso tirar qualquer dúvida e ajudar no próximo passo.`,
    Negociação: `Olá, ${first}! Vamos fechar os pontos que faltam da negociação? Estou à disposição.`,
    Fechado: `Olá, ${first}! Obrigado pela confiança. Qualquer dúvida no pós-venda, pode me chamar.`,
    Perdido: `Olá, ${first}! Se voltar a procurar imóvel, posso te enviar opções dentro do seu perfil.`,
  };
  const signature = brokerName ? `\n\n${brokerName}` : '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(templates[lead.stage] + signature)}`;
}

export const isTaskOverdue = (task: Task, today = todayKey()) => task.status === 'pendente' && !!task.date && task.date < today;
export const isTaskToday = (task: Task, today = todayKey()) => task.status === 'pendente' && task.date === today;
export const isLeadOpen = (lead: Lead) => lead.stage !== 'Fechado' && lead.stage !== 'Perdido';
export const leadStoppedDays = (lead: Lead, today = todayKey()) => Math.max(0, daysBetween(lead.updatedAt.slice(0, 10), today));
export const isLeadStopped = (lead: Lead, today = todayKey(), limit = 3) => isLeadOpen(lead) && leadStoppedDays(lead, today) >= limit;
export const isLeadOverdue = (lead: Lead, today = todayKey()) => isLeadOpen(lead) && !!lead.nextDate && lead.nextDate < today;

export function commissionForLead(lead: Lead, properties: PropertyItem[]) {
  const property = properties.find((p) => p.id === lead.propertyId);
  const base = property?.price || lead.budget || 0;
  const percent = property?.commissionPercent || 5;
  return { base, percent, value: (base * percent) / 100, property };
}

export function buildReport(data: CrmData, days: number | null, today = todayKey()) {
  const start = days ? addDays(-(days - 1), parseDate(today)) : '0000-01-01';
  const inPeriod = (key: string) => !!key && key >= start && key <= today;
  const tasks = data.tasks.filter((t) => days === null || inPeriod(t.date) || inPeriod(t.completedAt.slice(0, 10)));
  const resolved = tasks.filter((t) => t.status === 'resolvida');
  const pending = tasks.filter((t) => t.status === 'pendente');
  const overdue = pending.filter((t) => isTaskOverdue(t, today));
  const leads = data.leads.filter((l) => days === null || inPeriod(l.createdAt.slice(0, 10)) || inPeriod(l.updatedAt.slice(0, 10)));
  const byStage = Object.fromEntries(STAGES.map((s) => [s, leads.filter((l) => l.stage === s).length])) as Record<Stage, number>;
  const closed = data.leads.filter((l) => l.stage === 'Fechado');
  const negotiating = data.leads.filter((l) => l.stage === 'Proposta' || l.stage === 'Negociação');
  const commissionClosed = closed.reduce((sum, l) => sum + commissionForLead(l, data.properties).value, 0);
  const commissionForecast = negotiating.reduce((sum, l) => sum + commissionForLead(l, data.properties).value, 0);
  const conversion = data.leads.length ? (closed.length / data.leads.length) * 100 : 0;
  return { start, tasks, resolved, pending, overdue, leads, byStage, closed, negotiating, commissionClosed, commissionForecast, conversion };
}

export function validateBackup(value: unknown): CrmData {
  if (!value || typeof value !== 'object') throw new Error('Arquivo inválido.');
  const v = value as Partial<CrmData>;
  if (!Array.isArray(v.leads) || !Array.isArray(v.tasks) || !Array.isArray(v.properties)) {
    throw new Error('Backup sem leads, tarefas ou imóveis.');
  }
  return {
    version: 1,
    brokerName: typeof v.brokerName === 'string' ? v.brokerName : '',
    leads: v.leads as Lead[],
    tasks: v.tasks as Task[],
    properties: v.properties as PropertyItem[],
    exemplo: v.exemplo === true ? true : undefined,
  };
}

export function seedData(now = new Date()): CrmData {
  const iso = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 10).toISOString();
  const properties: PropertyItem[] = [
    { id: 'imovel-1', title: 'Apartamento 3 quartos — Vila Arens', type: 'Apartamento', neighborhood: 'Vila Arens', city: 'Jundiaí', price: 620000, bedrooms: 3, status: 'Disponível', commissionPercent: 5, notes: 'Varanda gourmet, 2 vagas.', createdAt: iso(-20) },
    { id: 'imovel-2', title: 'Casa em condomínio — Eloy Chaves', type: 'Casa', neighborhood: 'Eloy Chaves', city: 'Jundiaí', price: 980000, bedrooms: 4, status: 'Disponível', commissionPercent: 5, notes: 'Piscina e área gourmet.', createdAt: iso(-15) },
    { id: 'imovel-3', title: 'Studio próximo à estação', type: 'Studio', neighborhood: 'Centro', city: 'Jundiaí', price: 285000, bedrooms: 1, status: 'Reservado', commissionPercent: 4, notes: 'Ideal para investidor.', createdAt: iso(-8) },
  ];
  const leads: Lead[] = [
    { id: 'lead-1', name: 'Mariana Costa', phone: '11987654321', email: 'mariana@exemplo.com', stage: 'Visita', interest: 'Apartamento 3 quartos', propertyId: 'imovel-1', budget: 650000, nextAction: 'Confirmar visita', nextDate: addDays(0, now), notes: 'Quer mudar em 60 dias.', createdAt: iso(-6), updatedAt: iso(-1), history: [{ at: iso(-6), text: 'Lead criado' }, { at: iso(-1), text: 'Visita agendada' }] },
    { id: 'lead-2', name: 'Carlos Mendes', phone: '11976543210', email: '', stage: 'Proposta', interest: 'Casa em condomínio', propertyId: 'imovel-2', budget: 950000, nextAction: 'Cobrar retorno da proposta', nextDate: addDays(-2, now), notes: 'Aguardando aprovação da esposa.', createdAt: iso(-18), updatedAt: iso(-5), history: [{ at: iso(-18), text: 'Lead criado' }, { at: iso(-5), text: 'Proposta enviada' }] },
    { id: 'lead-3', name: 'Juliana Prado', phone: '11965432109', email: '', stage: 'Novo', interest: 'Studio para investir', propertyId: 'imovel-3', budget: 300000, nextAction: 'Primeiro contato', nextDate: addDays(-1, now), notes: 'Veio do Instagram.', createdAt: iso(-1), updatedAt: iso(-1), history: [{ at: iso(-1), text: 'Lead criado' }] },
    { id: 'lead-4', name: 'Roberto Alves', phone: '11954321098', email: '', stage: 'Negociação', interest: 'Apartamento', propertyId: 'imovel-1', budget: 600000, nextAction: 'Enviar contraproposta', nextDate: addDays(1, now), notes: 'Tem financiamento pré-aprovado.', createdAt: iso(-25), updatedAt: iso(0), history: [{ at: iso(-25), text: 'Lead criado' }, { at: iso(0), text: 'Contraproposta recebida' }] },
    { id: 'lead-5', name: 'Fernanda Lima', phone: '11943210987', email: '', stage: 'Fechado', interest: 'Studio', propertyId: 'imovel-3', budget: 285000, nextAction: 'Pós-venda', nextDate: addDays(7, now), notes: 'Contrato assinado.', createdAt: iso(-40), updatedAt: iso(-3), history: [{ at: iso(-40), text: 'Lead criado' }, { at: iso(-3), text: 'Venda fechada' }] },
  ];
  const tasks: Task[] = [
    { id: 'tarefa-1', title: 'Cobrar retorno da proposta', leadId: 'lead-2', type: 'Retorno', date: addDays(-2, now), time: '10:00', status: 'pendente', notes: '', createdAt: iso(-5), completedAt: '' },
    { id: 'tarefa-2', title: 'Primeiro contato com Juliana', leadId: 'lead-3', type: 'Ligação', date: addDays(-1, now), time: '09:30', status: 'pendente', notes: '', createdAt: iso(-1), completedAt: '' },
    { id: 'tarefa-3', title: 'Visita apartamento Vila Arens', leadId: 'lead-1', type: 'Visita', date: addDays(0, now), time: '15:00', status: 'pendente', notes: 'Levar chave reserva.', createdAt: iso(-1), completedAt: '' },
    { id: 'tarefa-4', title: 'Enviar simulação de financiamento', leadId: 'lead-4', type: 'Documentos', date: addDays(0, now), time: '11:00', status: 'resolvida', notes: '', createdAt: iso(-2), completedAt: iso(0) },
    { id: 'tarefa-5', title: 'Enviar contraproposta', leadId: 'lead-4', type: 'Retorno', date: addDays(1, now), time: '09:00', status: 'pendente', notes: '', createdAt: iso(0), completedAt: '' },
  ];
  return { version: 1, brokerName: '', leads, tasks, properties, exemplo: true };
}

export const emptyData = (): CrmData => ({ version: 1, brokerName: '', leads: [], tasks: [], properties: [], exemplo: false });
