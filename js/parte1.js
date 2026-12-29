const $ = id => document.getElementById(id);
const KEY = "lelash_v2";
const MARCOS = [500, 1000, 2000, 3500, 5000];
const hojeStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const brl = v => "R$ " + (Number(v) || 0).toFixed(2).replace(".", ",");
const brlCurto = v => brl(v).replace(",00", "");

let dados = JSON.parse(localStorage.getItem(KEY) || "null") || {
  nome: "LÊ LASH", meta: 5000, metaMensal: 1000, marcos: 0,
  atend: [], despesas: [], reserva: 0, metasExtra: []
};
let aba = "inicio", agVisao = "dia", agData = hojeStr(), remarcando = null, celebrar = false;

const concluidos = d => d.atend.filter(a => a.status === "concluido");
const fatTotal = d => concluidos(d).reduce((s, a) => s + a.valor, 0);
const fatDia = dt => concluidos(dados).filter(a => a.data === dt).reduce((s, a) => s + a.valor, 0);
const fatMes = (d = dados, m = hojeStr().slice(0,7)) =>
  concluidos(d).filter(a => a.data.startsWith(m)).reduce((s, a) => s + a.valor, 0);
const clientesUnicas = d => new Set(concluidos(d).map(a => a.cliente.trim().toLowerCase())).size;
const diasComAtend = d => new Set(concluidos(d).map(a => a.data)).size;

const CONQUISTAS = [
  ["🌸", "Primeira cliente", d => d.atend.length >= 1],
  ["💅", "Primeiro atendimento concluído", d => concluidos(d).length >= 1],
  ["💰", "Primeiros R$ 500", d => fatTotal(d) >= 500],
  ["👥", "10 clientes atendidas", d => clientesUnicas(d) >= 10],
  ["⭐", "20 clientes atendidas", d => clientesUnicas(d) >= 20],
  ["📅", "Primeira semana completa", d => diasComAtend(d) >= 7],
  ["🏆", "Meta mensal alcançada", d => fatMes(d) >= d.metaMensal]
];

const METAS_PADRAO = [
  [500, "Primeiros passos"], [1000, "Pequena empreendedora"],
  [2000, "Olhar de sucesso"], [3500, "Crescimento acelerado"], [5000, "Sonho LÊ LASH"]
];

function salvar(){ localStorage.setItem(KEY, JSON.stringify(dados)); }

function avisar(msg){
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

function checarMarcos(){
  const f = fatTotal(dados);
  const atingidos = MARCOS.filter(v => f >= v).length;
  if (atingidos > dados.marcos){
    celebrar = true;
    const v = MARCOS[atingidos - 1];
    avisar(`🎉 Você chegou a ${brl(v)}! A personagem comemora!`);
  }
  dados.marcos = atingidos;
}

function finalizar(msg){
  salvar();
  const antes = dados.marcos;
  checarMarcos();
  if (dados.marcos === antes) avisar(msg);
  render();
}

function ocupado(data, hora, ignorar){
  return dados.atend.some(a => a.id !== ignorar && a.status !== "cancelado" && a.data === data && a.hora === hora);
}

/* ---------- PERSONAGEM ---------- */
function personagem(comemora){
  return `<div class="pers anda ${comemora ? "comemora" : ""}" id="pers">
  <svg viewBox="0 0 50 90" width="50" height="90">
    <ellipse cx="25" cy="87" rx="14" ry="3" fill="#493A40" opacity=".15"/>
    <rect x="19" y="72" width="5" height="14" fill="#F2C7A5"/>
    <rect x="26" y="72" width="5" height="14" fill="#F2C7A5"/>
    <path d="M17 36 L33 36 L40 72 L10 72 Z" fill="#6FA0D8"/>
    <circle cx="25" cy="22" r="12" fill="#F2C7A5"/>
    <path d="M12 24 Q11 7 25 7 Q39 7 38 24 L40 52 L35 52 L35 24 Q25 12 15 24 L15 52 L10 52 Z" fill="#3B2A22"/>
    <circle cx="21" cy="23" r="1.4" fill="#493A40"/>
    <circle cx="29" cy="23" r="1.4" fill="#493A40"/>
    <path d="M21 28 Q25 31 29 28" stroke="#C9879B" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  </svg>
</div>`;
}

/* ---------- INÍCIO ---------- */
function telaInicio(){
  const f = fatTotal(dados);
  const pct = Math.min(100, (f / dados.meta) * 100);
  const hoje = hojeStr();
  const prox = dados.atend
    .filter(a => a.status === "agendado" && a.data >= hoje)
    .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))[0];
  const ultimos = concluidos(dados).slice(0, 5);
  const marcosHtml = MARCOS.map(v => {
    const p = Math.min(100, v / dados.meta * 100);
    return `<div class="marco" style="left:${6 + p * 0.88}%">${brlCurto(v)}</div>`;
  }).join("");

  return `
  <section class="card">
    <h2>Faturamento acumulado</h2>
    <div class="big">${brl(f)}</div>
    <div class="barra"><div class="preench" style="width:${pct.toFixed(1)}%"></div></div>
    <small>${pct.toFixed(0)}% da meta de ${brl(dados.meta)} · faltam ${brl(Math.max(0, dados.meta - f))}</small>
  </section>

  <section class="card">
    <h2>Sua jornada</h2>
    <div class="cena">
      ${marcosHtml}
      <div id="persWrap" style="position:absolute;left:${6 + pct * 0.88}%;bottom:0;transform:translateX(-50%)">${personagem(celebrar)}</div>
      <div class="chao"></div>
    </div>
    <p class="vazio">Hoje você faturou ${brl(fatDia(hoje))}. Cada atendimento concluído faz ela andar.</p>
  </section>

  <section class="grade">
    <div class="mini">Hoje<strong>${brl(fatDia(hoje))}</strong></div>
    <div class="mini">Este mês<strong>${brl(fatMes())}</strong></div>
    <div class="mini">Clientes atendidas<strong>${clientesUnicas(dados)}</strong></div>
    <div class="mini">Próximo horário<strong>${prox ? prox.hora + " · " + prox.cliente : "Nenhum"}</strong></div>
  </section>

  <section class="card">
    <h2>Atalhos</h2>
    <button class="pq" onclick="ir('agenda')">Agendar cliente</button>
    <button class="pq sec" onclick="ir('financeiro')">Adicionar despesa</button>
  </section>

  <form class="card" onsubmit="event.preventDefault();salvarAtendInicio()">
    <h2>Registrar atendimento</h2>
    <input id="i-cli" placeholder="Nome da cliente">
    <input id="i-proc" placeholder="Procedimento (ex.: Volume russo)">
    <div class="g2">
      <input id="i-val" type="number" step="0.01" placeholder="Valor recebido (R$)">
      <input id="i-cus" type="number" step="0.01" placeholder="Custo materiais (R$)">
    </div>
    <div class="g2">
      <input id="i-data" type="date" value="${hoje}">
      <select id="i-pag"><option>Pix</option><option>Cartão</option><option>Dinheiro</option></select>
    </div>
    <button type="submit">Salvar atendimento</button>
  </form>

  <section class="card">
    <h2>Últimos atendimentos</h2>
    ${ultimos.map(a => `<div class="linha"><div>${a.cliente}<small><br>${a.proc || "—"} · ${a.data.split("-").reverse().join("/")}</small></div><b>${brl(a.valor)}</b></div>`).join("") || '<p class="vazio">Nenhum atendimento ainda.</p>'}
  </section>`;
}

function salvarAtendInicio(){
  const cli = $("i-cli").value.trim();
  const val = parseFloat($("i-val").value);
  if (!cli) return avisar("Informe o nome da cliente.");
  if (!(val > 0)) return avisar("Informe um valor válido.");
  dados.atend.unshift({
    id: Date.now(), cliente: cli, tel: "", proc: $("i-proc").value.trim(),
    valor: val, custo: parseFloat($("i-cus").value) || 0, pag: $("i-pag").value,
    data: $("i-data").value || hojeStr(), hora: "", status: "concluido"
  });
  finalizar("Atendimento registrado 💅");
}
