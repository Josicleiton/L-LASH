/* ---------- AGENDA ---------- */
function intervaloAgenda(){
  const [y, m, d] = agData.split("-").map(Number);
  const base = new Date(y, m - 1, d);
  if (agVisao === "dia") return [agData, agData];
  if (agVisao === "semana"){
    const fim = new Date(base); fim.setDate(fim.getDate() + 6);
    return [agData, hojeStr(fim)];
  }
  return [`${y}-${String(m).padStart(2,"0")}-01`, hojeStr(new Date(y, m, 0))];
}

function telaAgenda(){
  const [ini, fim] = intervaloAgenda();
  const lista = dados.atend
    .filter(a => a.data >= ini && a.data <= fim && a.hora)
    .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));

  const cards = lista.map(a => {
    const tagClasse = a.status === "concluido" ? "ok" : a.status === "cancelado" ? "can" : "";
    const txt = a.status === "concluido" ? "Concluído" : a.status === "cancelado" ? "Cancelado" : "Agendado";
    const acoes = a.status === "agendado" ? `
      <div class="g2" style="margin-top:8px">
        <button class="sec" onclick="concluir(${a.id})">Concluir</button>
        <button class="sec" onclick="cancelar(${a.id})">Cancelar</button>
        <button class="sec" onclick="iniciarRemarcar(${a.id})">Remarcar</button>
        <button class="sec" onclick="whatsapp(${a.id})">WhatsApp</button>
      </div>` : "";
    const remarcar = remarcando === a.id ? `
      <div class="g2" style="margin-top:8px">
        <input id="r-data" type="date" value="${a.data}">
        <input id="r-hora" type="time" value="${a.hora}">
      </div>
      <button onclick="remarcar(${a.id})">Salvar nova data</button>` : "";
    return `<div class="card">
      <div class="linha" style="border:none;padding:0">
        <div><b>${a.hora} · ${a.cliente}</b><small><br>${a.proc || "—"} · ${a.data.split("-").reverse().join("/")}${a.valor ? " · " + brl(a.valor) : ""}</small></div>
        <span class="tag ${tagClasse}">${txt}</span>
      </div>${acoes}${remarcar}
    </div>`;
  }).join("");

  return `
  <section class="card">
    <h2>Agenda</h2>
    <div class="g2">
      <select onchange="agVisao=this.value;render()">
        <option value="dia" ${agVisao==="dia"?"selected":""}>Dia</option>
        <option value="semana" ${agVisao==="semana"?"selected":""}>Semana</option>
        <option value="mes" ${agVisao==="mes"?"selected":""}>Mês</option>
      </select>
      <input type="date" value="${agData}" onchange="agData=this.value;render()">
    </div>
  </section>

  <form class="card" onsubmit="event.preventDefault();agendar()">
    <h2>Novo agendamento</h2>
    <input id="a-cli" placeholder="Nome da cliente">
    <input id="a-tel" type="tel" placeholder="Telefone com DDD (ex.: 11 99999-9999)">
    <input id="a-proc" placeholder="Procedimento">
    <div class="g2">
      <input id="a-data" type="date" value="${agData}">
      <input id="a-hora" type="time">
    </div>
    <input id="a-val" type="number" step="0.01" placeholder="Preço (R$)">
    <button type="submit">Confirmar agendamento</button>
  </form>

  ${cards || '<p class="vazio">Nenhum agendamento neste período.</p>'}`;
}

function agendar(){
  const cli = $("a-cli").value.trim();
  const data = $("a-data").value, hora = $("a-hora").value;
  const val = parseFloat($("a-val").value) || 0;
  if (!cli) return avisar("Informe o nome da cliente.");
  if (!data || !hora) return avisar("Escolha a data e o horário.");
  if (ocupado(data, hora)) return avisar("Esse horário já está ocupado.");
  dados.atend.unshift({
    id: Date.now(), cliente: cli, tel: $("a-tel").value.trim(), proc: $("a-proc").value.trim(),
    valor: val, custo: 0, pag: "", data, hora, status: "agendado"
  });
  agData = data;
  finalizar("Agendamento confirmado ✨");
}

function achar(id){ return dados.atend.find(a => a.id === id); }
function concluir(id){ const a = achar(id); a.status = "concluido"; finalizar("Atendimento concluído 🎉"); }
function cancelar(id){ const a = achar(id); a.status = "cancelado"; finalizar("Agendamento cancelado."); }
function iniciarRemarcar(id){ remarcando = id; render(); }
function remarcar(id){
  const data = $("r-data").value, hora = $("r-hora").value;
  if (!data || !hora) return avisar("Escolha a nova data e horário.");
  if (ocupado(data, hora, id)) return avisar("Esse horário já está ocupado.");
  const a = achar(id);
  a.data = data; a.hora = hora; agData = data; remarcando = null;
  finalizar("Atendimento remarcado.");
}
function whatsapp(id){
  const a = achar(id);
  const digitos = (a.tel || "").replace(/\D/g, "");
  if (!digitos) return avisar("Cadastre o telefone desta cliente.");
  const dataBR = a.data.split("-").reverse().join("/");
  const msg = encodeURIComponent(`Oi ${a.cliente}! Confirmando seu horário de ${a.proc || "atendimento"} no dia ${dataBR} às ${a.hora}. Até lá! 💕`);
  window.open(`https://wa.me/55${digitos}?text=${msg}`, "_blank");
}

/* ---------- METAS ---------- */
function telaMetas(){
  const f = fatTotal(dados);
  const todas = [...METAS_PADRAO, ...dados.metasExtra.map(m => [m.valor, m.nome])];
  return `
  <section class="card">
    <h2>Meta principal</h2>
    <div class="big">${brl(f)} de ${brl(dados.meta)}</div>
    <div class="barra"><div class="preench" style="width:${Math.min(100, f/dados.meta*100).toFixed(1)}%"></div></div>
    <small>${Math.min(100, f/dados.meta*100).toFixed(0)}% · faltam ${brl(Math.max(0, dados.meta - f))}</small>
  </section>

  <section class="card">
    <h2>Minhas metas</h2>
    ${todas.map(([v, nome]) => {
      const ok = f >= v;
      const p = Math.min(100, f / v * 100);
      return `<div class="linha" style="display:block">
        <div style="display:flex;justify-content:space-between"><b>${brlCurto(v)} · ${nome}</b><span class="tag ${ok ? "ok" : ""}">${ok ? "✓ Alcançada" : "Faltam " + brl(v - f)}</span></div>
        <div class="barra" style="height:8px"><div class="preench" style="width:${p.toFixed(1)}%"></div></div>
      </div>`;
    }).join("")}
  </section>

  <form class="card" onsubmit="event.preventDefault();criarMeta()">
    <h2>Criar meta personalizada</h2>
    <input id="m-nome" placeholder="Nome da meta (ex.: Comprar cadeira nova)">
    <input id="m-valor" type="number" step="0.01" placeholder="Valor (R$)">
    <button type="submit">Adicionar meta</button>
  </form>

  <section class="card">
    <h2>Conquistas</h2>
    <div class="medalhas">
      ${CONQUISTAS.map(([icone, nome, fn]) => `<div class="${fn(dados) ? "ok" : ""}"><span>${icone}</span>${nome}</div>`).join("")}
    </div>
  </section>`;
}

function criarMeta(){
  const nome = $("m-nome").value.trim();
  const valor = parseFloat($("m-valor").value);
  if (!nome) return avisar("Dê um nome para a meta.");
  if (!(valor > 0)) return avisar("Informe um valor válido.");
  dados.metasExtra.push({ nome, valor });
  finalizar("Meta criada 🌟");
}

/* ---------- FINANCEIRO ---------- */
function telaFinanceiro(){
  const mes = hojeStr().slice(0, 7);
  const hoje = hojeStr();
  const inicioSemana = hojeStr(new Date(Date.now() - 6 * 86400000));
  const bruto = fatMes();
  const materiais = concluidos(dados).filter(a => a.data.startsWith(mes)).reduce((s, a) => s + a.custo, 0);
  const despMes = dados.despesas.filter(d => d.data.startsWith(mes)).reduce((s, d) => s + d.valor, 0);
  const lucro = bruto - materiais - despMes;
  const semana = concluidos(dados).filter(a => a.data >= inicioSemana && a.data <= hoje).reduce((s, a) => s + a.valor, 0);

  const agora = new Date();
  const meses = [];
  for (let i = 5; i >= 0; i--){
    const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
    const k = hojeStr(d).slice(0, 7);
    const nome = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    const v = concluidos(dados).filter(a => a.data.startsWith(k)).reduce((s, a) => s + a.valor, 0);
    meses.push({ nome, v });
  }
  const max = Math.max(1, ...meses.map(m => m.v));

  const movimentos = [
    ...concluidos(dados).map(a => ({ data: a.data, desc: `${a.cliente} · ${a.proc || "atendimento"}`, valor: a.valor, tipo: "+" })),
    ...dados.despesas.map(d => ({ data: d.data, desc: d.desc, valor: d.valor, tipo: "-" }))
  ].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 15);

  return `
  <section class="card">
    <h2>Faturamento bruto</h2>
    <div class="grade">
      <div class="mini">Hoje<strong>${brl(fatDia(hoje))}</strong></div>
      <div class="mini">Últimos 7 dias<strong>${brl(semana)}</strong></div>
      <div class="mini">Este mês<strong>${brl(bruto)}</strong></div>
      <div class="mini">Total geral<strong>${brl(fatTotal(dados))}</strong></div>
    </div>
  </section>

  <section class="card">
    <h2>Resultado do mês</h2>
    <div class="linha"><span>Faturamento bruto</span><b>${brl(bruto)}</b></div>
    <div class="linha"><span>Gastos com materiais</span><b>- ${brl(materiais)}</b></div>
    <div class="linha"><span>Despesas</span><b>- ${brl(despMes)}</b></div>
    <div class="linha"><span><b>Lucro estimado</b></span><b>${brl(lucro)}</b></div>
  </section>

  <section class="card">
    <h2>Comparação entre meses</h2>
    <div class="barras">
      ${meses.map(m => `<div><i style="height:${Math.max(3, m.v / max * 110)}px"></i>${m.nome}<br>${brlCurto(m.v)}</div>`).join("")}
    </div>
  </section>

  <form class="card" onsubmit="event.preventDefault();adicionarDespesa()">
    <h2>Adicionar despesa</h2>
    <input id="d-desc" placeholder="Descrição (ex.: Cílios, aluguel, transporte)">
    <div class="g2">
      <input id="d-valor" type="number" step="0.01" placeholder="Valor (R$)">
      <input id="d-data" type="date" value="${hoje}">
    </div>
    <button type="submit">Salvar despesa</button>
  </form>

  <form class="card" onsubmit="event.preventDefault();guardarReserva()">
    <h2>Reserva para expandir o LÊ LASH 🌟</h2>
    <div class="big">${brl(dados.reserva)}</div>
    <input id="f-res" type="number" step="0.01" placeholder="Valor a guardar (R$)">
    <button type="submit" class="sec">Guardar na reserva</button>
  </form>

  <section class="card">
    <h2>Movimentações</h2>
    ${movimentos.map(m => `<div class="linha"><div>${m.desc}<small><br>${m.data.split("-").reverse().join("/")}</small></div><b style="color:${m.tipo==="+"?"#3d7a4a":"#a04d4d"}">${m.tipo} ${brl(m.valor)}</b></div>`).join("") || '<p class="vazio">Nenhuma movimentação ainda.</p>'}
  </section>`;
}

function adicionarDespesa(){
  const desc = $("d-desc").value.trim();
  const valor = parseFloat($("d-valor").value);
  if (!desc) return avisar("Descreva a despesa.");
  if (!(valor > 0)) return avisar("Informe um valor válido.");
  dados.despesas.unshift({ id: Date.now(), desc, valor, data: $("d-data").value || hojeStr() });
  finalizar("Despesa salva.");
}

function guardarReserva(){
  const v = parseFloat($("f-res").value);
  if (!(v > 0)) return avisar("Informe um valor válido.");
  dados.reserva += v;
  finalizar("Valor guardado para o seu sonho 🌟");
}

/* ---------- PERFIL ---------- */
function telaPerfil(){
  return `
  <form class="card" onsubmit="event.preventDefault();salvarPerfil()">
    <h2>Configurações do negócio</h2>
    <input id="p-nome" value="${dados.nome}" placeholder="Nome do negócio">
    <div class="g2">
      <div><small>Meta principal (R$)</small><input id="p-meta" type="number" value="${dados.meta}"></div>
      <div><small>Meta mensal (R$)</small><input id="p-mensal" type="number" value="${dados.metaMensal}"></div>
    </div>
    <button type="submit">Salvar configurações</button>
  </form>

  <section class="card">
    <h2>Backup dos dados</h2>
    <p class="vazio">Copie este texto e guarde em um lugar seguro (WhatsApp, bloco de notas). Para restaurar, cole de volta abaixo.</p>
    <textarea id="p-backup" rows="5" readonly>${JSON.stringify(dados)}</textarea>
    <textarea id="p-restaurar" rows="3" placeholder="Cole aqui o backup para restaurar"></textarea>
    <button class="sec" onclick="restaurar()">Restaurar backup</button>
  </section>

  <section class="card">
    <h2>Zona de cuidado</h2>
    <button class="sec" onclick="zerar()">Apagar todos os dados</button>
  </section>`;
}

function salvarPerfil(){
  const nome = $("p-nome").value.trim();
  const meta = parseFloat($("p-meta").value);
  const mensal = parseFloat($("p-mensal").value);
  if (!nome) return avisar("Informe o nome do negócio.");
  if (!(meta > 0) || !(mensal > 0)) return avisar("As metas precisam ser valores maiores que zero.");
  dados.nome = nome; dados.meta = meta; dados.metaMensal = mensal;
  finalizar("Configurações salvas ✨");
}

function restaurar(){
  try {
    const obj = JSON.parse($("p-restaurar").value);
    if (!obj || !Array.isArray(obj.atend)) throw new Error();
    dados = obj;
    finalizar("Backup restaurado.");
  } catch {
    avisar("Esse texto não é um backup válido.");
  }
}

function zerar(){
  if (!confirm("Apagar todos os atendimentos, despesas e metas? Isso não pode ser desfeito.")) return;
  dados = { nome: dados.nome, meta: 5000, metaMensal: 1000, marcos: 0, atend: [], despesas: [], reserva: 0, metasExtra: [] };
  finalizar("Dados apagados.");
}

/* ---------- NAVEGAÇÃO ---------- */
const ABAS = [["inicio","Início"],["agenda","Agenda"],["metas","Metas"],["financeiro","Financeiro"],["perfil","Perfil"]];
const TELAS = { inicio: telaInicio, agenda: telaAgenda, metas: telaMetas, financeiro: telaFinanceiro, perfil: telaPerfil };

function ir(id){ aba = id; render(); window.scrollTo(0, 0); }

function render(){
  const html = TELAS[aba]();
  $("main").innerHTML = html;
  $("nav").innerHTML = ABAS.map(([id, n]) =>
    `<button class="${aba === id ? "on" : ""}" onclick="ir('${id}')">${n}</button>`
  ).join("");
  celebrar = false;
}

render();
