const SAVE_KEY = "neon_nexus_tycoon_save_v1";

const baseState = {
  tick: 0,
  credits: 220,
  energy: 120,
  data: 0,
  pop: 90,
  satisfaction: 68,
  security: 62,
  heat: 0,
  influence: 0,
  cycleLength: 1,
  districts: {
    residencial: 1,
    industrial: 1,
    tecnohub: 0,
    agrodomo: 0,
    defesaOrbital: 0,
  },
  upgrades: {
    dronesLogistica: false,
    fusaoFria: false,
    neuroRede: false,
    senadoIA: false,
    portalComercial: false,
  },
  missions: {
    first1000: false,
    district5: false,
    influence200: false,
  },
  events: ["Campanha iniciada: estabeleça os primeiros distritos da cidade."],
};

let state = loadState();

const statDefs = [
  ["Ciclo", () => `${state.tick}`],
  ["Créditos", () => fmt(state.credits)],
  ["Energia", () => fmt(state.energy)],
  ["Dados", () => fmt(state.data)],
  ["População", () => fmt(state.pop)],
  ["Satisfação", () => `${clamp(state.satisfaction, 0, 100)}%`],
  ["Segurança", () => `${clamp(state.security, 0, 100)}%`],
  ["Calor Sistêmico", () => `${clamp(state.heat, 0, 100)}%`],
  ["Influência Global", () => fmt(state.influence)],
  ["Multiplicador", () => `${state.cycleLength.toFixed(2)}x`],
];

const actions = [
  {
    name: "💼 Contratos Rápidos",
    description: "Gera créditos imediatos, mas aumenta o calor sistêmico.",
    can: () => true,
    do: () => {
      const gain = 90 + state.industrial * 18 + state.tecnohub * 12;
      state.credits += gain;
      state.heat += 5;
      addEvent(`Contratos executados: +${fmt(gain)} créditos.`);
    },
  },
  {
    name: "⚡ Comprar Células de Energia",
    description: "Converte créditos em energia para manter a produção alta.",
    can: () => state.credits >= 110,
    do: () => {
      state.credits -= 110;
      state.energy += 95;
      addEvent("Lote energético adquirido para os próximos ciclos.");
    },
  },
  {
    name: "📡 Campanha de Mídia Urbana",
    description: "Aumenta satisfação e influência a custo de créditos.",
    can: () => state.credits >= 180,
    do: () => {
      state.credits -= 180;
      state.satisfaction += 9;
      state.influence += 25;
      addEvent("A campanha viralizou: cidadãos mais engajados.");
    },
  },
  {
    name: "🛡️ Força Tática",
    description: "Reduz calor sistêmico e aumenta segurança.",
    can: () => state.credits >= 220,
    do: () => {
      state.credits -= 220;
      state.heat -= 10;
      state.security += 7;
      addEvent("Equipes táticas estabilizaram zonas críticas.");
    },
  },
];

const districtDefs = [
  {
    key: "residencial",
    name: "Residencial Vertical",
    cost: (lvl) => 210 + lvl * 110,
    text: "Aumenta população e satisfação base.",
    build: () => {
      state.pop += 24;
      state.satisfaction += 2;
      state.energy -= 5;
    },
  },
  {
    key: "industrial",
    name: "Fábrica Modular",
    cost: (lvl) => 300 + lvl * 150,
    text: "Impulsiona créditos por ciclo, mas gera calor.",
    build: () => {
      state.heat += 3;
      state.energy -= 8;
    },
  },
  {
    key: "tecnohub",
    name: "TecnoHub Quântico",
    cost: (lvl) => 480 + lvl * 260,
    text: "Aumenta ganho de dados e eficiência de upgrades.",
    build: () => {
      state.data += 20;
      state.energy -= 12;
    },
  },
  {
    key: "agrodomo",
    name: "Agrodomo Sintético",
    cost: (lvl) => 390 + lvl * 190,
    text: "Melhora satisfação e reduz custo social de crescimento.",
    build: () => {
      state.satisfaction += 4;
      state.heat -= 2;
    },
  },
  {
    key: "defesaOrbital",
    name: "Defesa Orbital",
    cost: (lvl) => 760 + lvl * 350,
    text: "Eleva segurança e protege contra eventos ruins.",
    build: () => {
      state.security += 6;
      state.energy -= 15;
    },
  },
];

const researchDefs = [
  {
    key: "dronesLogistica",
    name: "Drones de Logística",
    costCredits: 420,
    costData: 90,
    benefit: "+15% créditos por ciclo",
  },
  {
    key: "fusaoFria",
    name: "Reator de Fusão Fria",
    costCredits: 900,
    costData: 260,
    benefit: "+35 energia por ciclo",
  },
  {
    key: "neuroRede",
    name: "Neuro-Rede Cidadã",
    costCredits: 1400,
    costData: 420,
    benefit: "+12 satisfação base e +10% dados",
  },
  {
    key: "senadoIA",
    name: "Senado de IA",
    costCredits: 2100,
    costData: 700,
    benefit: "Reduz perdas em crises e desbloqueia ciclo 2x",
  },
  {
    key: "portalComercial",
    name: "Portal Comercial Interplanetário",
    costCredits: 3400,
    costData: 1200,
    benefit: "+40% influência e vitórias de campanha longa",
  },
];

function fmt(n) {
  return Math.max(0, Math.floor(n)).toLocaleString("pt-BR");
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function addEvent(text) {
  state.events.unshift(`[Ciclo ${state.tick}] ${text}`);
  state.events = state.events.slice(0, 10);
}

function buildDistrict(key) {
  const def = districtDefs.find((d) => d.key === key);
  const lvl = state.districts[key];
  const cost = def.cost(lvl);

  if (state.credits < cost) return;
  state.credits -= cost;
  state.districts[key] += 1;
  def.build();
  addEvent(`${def.name} expandido para nível ${state.districts[key]}.`);
  render();
}

function buyResearch(key) {
  const def = researchDefs.find((r) => r.key === key);
  if (state.upgrades[key]) return;
  if (state.credits < def.costCredits || state.data < def.costData) return;

  state.credits -= def.costCredits;
  state.data -= def.costData;
  state.upgrades[key] = true;

  if (key === "neuroRede") state.satisfaction += 12;
  if (key === "senadoIA") state.cycleLength = 2;
  addEvent(`Pesquisa concluída: ${def.name}.`);
  render();
}

function applyMissions() {
  if (!state.missions.first1000 && state.credits >= 1000) {
    state.missions.first1000 = true;
    state.data += 140;
    addEvent("Missão completa: Caixa forte (1000 créditos). Recompensa: +140 dados.");
  }

  const totalDistricts = Object.values(state.districts).reduce((a, b) => a + b, 0);
  if (!state.missions.district5 && totalDistricts >= 12) {
    state.missions.district5 = true;
    state.credits += 900;
    state.satisfaction += 8;
    addEvent("Missão completa: Arquiteto Metropolitano. Recompensa: +900 créditos.");
  }

  if (!state.missions.influence200 && state.influence >= 200) {
    state.missions.influence200 = true;
    state.security += 10;
    addEvent("Missão completa: Potência Global. Recompensa: +10 segurança.");
  }
}

function randomEvent() {
  if (Math.random() > 0.17) return;

  const shield = state.districts.defesaOrbital + (state.upgrades.senadoIA ? 2 : 0);
  const roll = Math.random();

  if (roll < 0.36) {
    const loss = Math.max(40, 180 - shield * 25);
    state.credits -= loss;
    state.satisfaction -= 5;
    addEvent(`Greve de infraestrutura: -${fmt(loss)} créditos.`);
  } else if (roll < 0.7) {
    const gain = 110 + state.tecnohub * 20;
    state.data += gain;
    state.influence += 15;
    addEvent(`Achado científico raro: +${fmt(gain)} dados.`);
  } else {
    state.energy += 55;
    state.security += 4;
    addEvent("Aliança estratégica trouxe suporte energético e militar.");
  }
}

function tickGame() {
  state.tick += 1;

  const industryMult = state.upgrades.dronesLogistica ? 1.15 : 1;
  const portalMult = state.upgrades.portalComercial ? 1.4 : 1;
  const dataMult = state.upgrades.neuroRede ? 1.1 : 1;

  const creditIncome =
    (26 + state.districts.industrial * 42 + state.districts.tecnohub * 16) *
    industryMult *
    portalMult;
  const energyIncome =
    11 + state.districts.agrodomo * 7 + (state.upgrades.fusaoFria ? 35 : 0);
  const dataIncome =
    (6 + state.districts.tecnohub * 14 + state.districts.defesaOrbital * 3) * dataMult;
  const influenceIncome =
    (state.districts.residencial * 2 + state.districts.tecnohub * 3) * portalMult;

  state.credits += creditIncome * state.cycleLength;
  state.energy += energyIncome * state.cycleLength;
  state.data += dataIncome * state.cycleLength;
  state.influence += influenceIncome * state.cycleLength;

  const popGrowth = 1 + state.districts.residencial * 2 + state.districts.agrodomo;
  const energyDemand = Math.max(20, state.pop * 0.08 + state.districts.industrial * 6);

  state.pop += popGrowth;
  state.energy -= energyDemand;

  if (state.energy < 0) {
    state.satisfaction -= 8;
    state.security -= 3;
    state.heat += 5;
    state.energy = 0;
    addEvent("Apagão setorial: satisfação e segurança caíram.");
  }

  state.heat += Math.max(0, state.districts.industrial - state.districts.agrodomo * 0.7);
  state.heat -= state.districts.defesaOrbital * 0.8;

  state.satisfaction += 0.2 + state.districts.agrodomo * 0.6 - state.heat * 0.035;
  state.security += 0.15 + state.districts.defesaOrbital * 0.5 - state.heat * 0.02;

  if (state.satisfaction < 35) {
    state.credits -= 45;
    state.influence -= 3;
  }

  if (state.security < 30) {
    state.credits -= 60;
    state.data -= 12;
  }

  applyMissions();
  randomEvent();

  state.satisfaction = clamp(state.satisfaction, 0, 100);
  state.security = clamp(state.security, 0, 100);
  state.heat = clamp(state.heat, 0, 100);
  state.credits = Math.max(0, state.credits);
  state.data = Math.max(0, state.data);
  state.influence = Math.max(0, state.influence);

  if (state.upgrades.portalComercial && state.influence >= 1000) {
    addEvent("🏆 Vitória de Campanha Longa: você dominou a economia interplanetária.");
  }

  render();
}

function renderStats() {
  const grid = document.querySelector("#statsGrid");
  grid.innerHTML = statDefs
    .map(
      ([k, fn]) =>
        `<div class="stat-item"><strong>${k}</strong><span>${fn()}</span></div>`
    )
    .join("");
}

function renderActions() {
  const root = document.querySelector("#actions");
  root.innerHTML = "";

  actions.forEach((action, index) => {
    const btn = document.createElement("button");
    btn.textContent = action.name;
    btn.disabled = !action.can();
    btn.title = action.description;
    btn.addEventListener("click", () => {
      action.do();
      render();
    });

    const wrap = document.createElement("div");
    wrap.className = "entry";
    wrap.innerHTML = `<h3>${index + 1}. ${action.name}</h3><p>${action.description}</p>`;
    wrap.appendChild(btn);
    root.appendChild(wrap);
  });
}

function renderResearch() {
  const root = document.querySelector("#researchList");
  root.innerHTML = "";

  researchDefs.forEach((r) => {
    const bought = state.upgrades[r.key];
    const canBuy = state.credits >= r.costCredits && state.data >= r.costData;

    const box = document.createElement("div");
    box.className = "entry";
    box.innerHTML = `
      <h3>${bought ? "✅" : "🧪"} ${r.name}</h3>
      <p>${r.benefit}</p>
      <p>Custo: ${fmt(r.costCredits)} créditos • ${fmt(r.costData)} dados</p>
      <button ${bought || !canBuy ? "disabled" : ""}>${bought ? "Concluída" : "Pesquisar"}</button>
    `;

    box.querySelector("button").addEventListener("click", () => buyResearch(r.key));
    root.appendChild(box);
  });
}

function renderDistricts() {
  const root = document.querySelector("#districtsList");
  root.innerHTML = "";

  districtDefs.forEach((d) => {
    const lvl = state.districts[d.key];
    const cost = d.cost(lvl);
    const can = state.credits >= cost;

    const box = document.createElement("div");
    box.className = "entry";
    box.innerHTML = `
      <h3>${d.name} • Nível ${lvl}</h3>
      <p>${d.text}</p>
      <p>Próxima expansão: ${fmt(cost)} créditos</p>
      <button ${can ? "" : "disabled"}>Expandir</button>
    `;

    box.querySelector("button").addEventListener("click", () => buildDistrict(d.key));
    root.appendChild(box);
  });
}

function renderEvents() {
  const root = document.querySelector("#eventsLog");
  root.innerHTML = state.events
    .map((line) => {
      let cls = "good";
      if (line.includes("Apagão") || line.includes("Greve")) cls = "bad";
      else if (line.includes("Missão")) cls = "warn";
      return `<div class="entry ${cls}"><p>${line}</p></div>`;
    })
    .join("");
}

function render() {
  renderStats();
  renderActions();
  renderResearch();
  renderDistricts();
  renderEvents();
}

function saveState() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(baseState);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(baseState),
      ...parsed,
      districts: { ...baseState.districts, ...parsed.districts },
      upgrades: { ...baseState.upgrades, ...parsed.upgrades },
      missions: { ...baseState.missions, ...parsed.missions },
      events: Array.isArray(parsed.events) ? parsed.events.slice(0, 10) : baseState.events,
    };
  } catch {
    return structuredClone(baseState);
  }
}

document.querySelector("#saveBtn").addEventListener("click", () => {
  saveState();
  addEvent("Progresso salvo manualmente.");
  render();
});

document.querySelector("#resetBtn").addEventListener("click", () => {
  state = structuredClone(baseState);
  saveState();
  render();
});

setInterval(() => {
  tickGame();
}, 1000);

setInterval(() => {
  saveState();
}, 20000);

render();
