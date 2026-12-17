import type { RawDoc } from "./chunk";
import type { RepoSummary } from "./types";

export const GITHUB_USER = process.env.GITHUB_USER ?? "lucasbrol";

/**
 * Projetos que o Lucas pediu para não mostrar (ex.: o TCC, para proteger a ideia).
 * Ficam fora do site e da base do assistente, mesmo sendo públicos no GitHub.
 */
export const HIDDEN_REPOS = ["parkfinder"];

/** Palavras que, num README, indicam texto sobre um projeto escondido. */
export const HIDDEN_TERMS = ["parkfinder", "estacionamento", "parking"];

export function isHiddenRepo(name: string): boolean {
  return HIDDEN_REPOS.includes(name.toLowerCase());
}

/**
 * Tira de um texto em Markdown as seções cujo título cita um projeto escondido
 * e qualquer linha que cite um deles.
 */
export function redactHidden(md: string): string {
  const hit = (line: string) => HIDDEN_TERMS.some((t) => line.toLowerCase().includes(t));
  const out: string[] = [];
  let skipLevel = 0;
  for (const line of md.split("\n")) {
    const heading = /^(#{1,6})\s/.exec(line);
    if (heading) {
      const level = heading[1].length;
      if (skipLevel && level <= skipLevel) skipLevel = 0;
      if (!skipLevel && hit(line)) {
        skipLevel = level;
        continue;
      }
    }
    if (skipLevel || hit(line)) continue;
    out.push(line);
  }
  return out.join("\n");
}

/** Repositórios de trabalhos em grupo hospedados em contas de colegas. */
export const COLLABORATIONS: RepoSummary[] = [
  {
    name: "Sismo",
    description: "Trabalho em grupo (SIN 323 – IA, UFV): Sismo, previsão da volatilidade de ativos da bolsa e de quanto desse risco vem das eleições.",
    url: "https://github.com/otavio-pierin/Sismo",
    language: "Python",
    topics: [],
    updatedAt: "",
    homepage: null,
    owner: "otavio-pierin",
    collaboration: true,
    featured: true,
    displayName: "Sismo",
    summary: {
      pt: "Como um sismógrafo da bolsa: não diz para que lado o preço vai, e sim quanto ele deve tremer. Prevê a volatilidade de 13 ativos e mede quanto desse risco vem das eleições, com testes estatísticos e um app em Streamlit.",
      en: "A seismograph for the stock market: it doesn't say which way prices go, but how much they should shake. It forecasts volatility for 13 assets and measures how much of that risk comes from elections, with statistical tests and a Streamlit app.",
    },
    event: {
      pt: "Apresentado na Mostra Acadêmica de Projetos em Inteligência Artificial da UFV, 2026",
      en: "Presented at UFV's Academic Showcase of Artificial Intelligence Projects, 2026",
    },
    photo: {
      src: "/sismo-mostra.jpg",
      width: 1200,
      height: 935,
      alt: {
        pt: "Lucas e os colegas de grupo ao lado do banner do Sismo, na UFV",
        en: "Lucas and his teammates next to the Sismo poster at UFV",
      },
    },
    poster: "/sismo-banner.pdf",
  },
  {
    name: "SIN393-Leukemia-Classification",
    description: "Trabalho em grupo (SIN 393 – Visão Computacional, UFV): CNNs em PyTorch (ResNet50, DenseNet121, EfficientNet-B3) que classificam células leucêmicas em imagens de microscópio.",
    url: "https://github.com/otavio-pierin/SIN393-Leukemia-Classification",
    language: "Jupyter Notebook",
    topics: [],
    updatedAt: "",
    homepage: null,
    owner: "otavio-pierin",
    collaboration: true,
    displayName: "Leukemia Classification",
    summary: {
      pt: "Trabalho em grupo (SIN 393 – Visão Computacional, UFV): CNNs em PyTorch (ResNet50, DenseNet121, EfficientNet-B3) que classificam células leucêmicas em imagens de microscópio. Melhor modelo: DenseNet121, F1-macro 0,80.",
      en: "Group project (Computer Vision, UFV): PyTorch CNNs (ResNet50, DenseNet121, EfficientNet-B3) that classify leukemic cells in microscope images. Best model: DenseNet121, macro F1 0.80.",
    },
  },
  {
    name: "AlphaPulse",
    description: "Trabalho em grupo (SIN 323 – IA, UFV): sentimento de notícias do Ibovespa com FinBERT-PT-BR ajustado (88,4% de acurácia) e teste rigoroso de previsão do mercado.",
    url: "https://github.com/otavio-pierin/AlphaPulse",
    language: "Python",
    topics: [],
    updatedAt: "",
    homepage: null,
    owner: "otavio-pierin",
    collaboration: true,
    summary: {
      pt: "Trabalho em grupo (SIN 323 – IA, UFV): sentimento de notícias do Ibovespa com FinBERT-PT-BR ajustado (88,4% de acurácia) e teste rigoroso de previsão do mercado.",
      en: "Group project (AI, UFV): Ibovespa news sentiment with a fine-tuned FinBERT-PT-BR (88.4% accuracy) and a rigorous market-prediction test.",
    },
  },
];

interface ProjectInfo {
  displayName?: string;
  summary: { pt: string; en: string };
  /** Trabalho em grupo (ganha a etiqueta no site). */
  group?: boolean;
}

/**
 * Textos revisados de cada projeto, por nome do repositório (minúsculas).
 * O card do site usa o resumo daqui; sem entrada, usa a descrição do GitHub.
 * A ordem das entradas é a ordem dos cards (destaques primeiro); repositórios
 * novos, sem entrada, aparecem depois, do mais recente para o mais antigo.
 */
export const PROJECTS: Record<string, ProjectInfo> = {
  "eventhub-playwright-tests": {
    displayName: "EventHub — Playwright",
    summary: {
      pt: "Automação de testes de API e UI com Playwright: 79 testes, Page Object Model, testes orientados a dados, rastreabilidade com os requisitos e CI que prova que os bugs antigos seriam pegos.",
      en: "API and UI test automation with Playwright: 79 tests, Page Object Model, data-driven tests, requirement traceability and CI that proves old bugs would be caught.",
    },
  },
  "eventhub-qa-project": {
    displayName: "EventHub QA",
    summary: {
      pt: "Projeto de QA manual: requisitos, cenários e casos de teste, execução, reporte de bugs com severidade e prioridade, reteste e fluxo no Jira.",
      en: "Manual QA project: requirements, test scenarios and cases, execution, bug reports with severity and priority, retesting and a Jira workflow.",
    },
  },
  portfolio: {
    displayName: "Este portfólio",
    summary: {
      pt: "Este site: Next.js com um assistente RAG (Gemini) que responde só o que sabe, testado com Vitest, Playwright, avaliação da IA e CI no GitHub Actions.",
      en: "This website: Next.js with a RAG assistant (Gemini) that only answers what it knows, tested with Vitest, Playwright, an AI evaluation and GitHub Actions CI.",
    },
  },
  "sin142-ridefleet": {
    displayName: "RideFleet",
    group: true,
    summary: {
      pt: "Trabalho em grupo (SIN 142 – Sistemas Distribuídos, UFV): serviço de transporte que delega e recebe corridas por leilão em uma federação, com Redis Streams, relógio de Lamport, saga, Nginx e Prometheus/Grafana.",
      en: "Group project (Distributed Systems, UFV): a ride service that hands off and takes rides through auctions in a federation, with Redis Streams, Lamport clocks, sagas, Nginx and Prometheus/Grafana.",
    },
  },
  labdeprog: {
    displayName: "LabDeProg — e-commerce",
    group: true,
    summary: {
      pt: "Trabalho em grupo: e-commerce de roupas em Django com cadastro, login e vitrine de produtos, testes com Pytest e Docker com MySQL.",
      en: "Group project: a Django clothing store with sign-up, login and a product showcase, Pytest tests and Docker with MySQL.",
    },
  },
  "sistema-de-eventos---sin-493": {
    displayName: "Agenda UFV",
    group: true,
    summary: {
      pt: "Trabalho em grupo (SIN 493 – Programação Web, UFV): agendamento de eventos com cadastro, login, busca e cancelamento, em PHP e JavaScript puros, sem frameworks nem banco.",
      en: "Group project (Web Programming, UFV): event scheduling with sign-up, login, search and cancellation, in plain PHP and JavaScript, with no frameworks or database.",
    },
  },
  "jogo-caipihead-em-python-": {
    displayName: "Caipihead",
    summary: {
      pt: "Jogo em Python com Pygame inspirado no Cuphead, com fases, menus, sprites, sons e tempos de speed run, feito para praticar orientação a objetos.",
      en: "A Python/Pygame game inspired by Cuphead, with levels, menus, sprites, sounds and speedrun times, built to practice object-oriented programming.",
    },
  },
  "jogo-cobrinha-em-python-": {
    displayName: "Jogo da cobrinha",
    summary: {
      pt: "Jogo da cobrinha (Snake) em Python com Pygame, feito para praticar orientação a objetos.",
      en: "A Snake game in Python with Pygame, built to practice object-oriented programming.",
    },
  },
  lucasbrol: {
    displayName: "Perfil do GitHub",
    summary: {
      pt: "README do meu perfil: cartão com todas as tecnologias que já usei e em qual projeto.",
      en: "My profile README: a card with every technology I've used and in which project.",
    },
  },
};

/** Junta os textos revisados (PROJECTS) aos repositórios e ordena os cards. */
export function enrichRepos(repos: RepoSummary[]): RepoSummary[] {
  const order = Object.keys(PROJECTS);
  const rank = (r: RepoSummary) => {
    const i = order.indexOf(r.name.toLowerCase());
    return i === -1 ? order.length : i;
  };
  return repos
    .filter((r) => !isHiddenRepo(r.name))
    .map((r) => {
      const collab = COLLABORATIONS.find((c) => c.url === r.url);
      if (collab)
        return {
          ...r,
          displayName: collab.displayName,
          summary: collab.summary,
          collaboration: true,
          ...(collab.featured ? { featured: true } : {}),
          ...(collab.event ? { event: collab.event } : {}),
          ...(collab.photo ? { photo: collab.photo } : {}),
          ...(collab.poster ? { poster: collab.poster } : {}),
        };
      const info = r.owner.toLowerCase() === GITHUB_USER.toLowerCase() ? PROJECTS[r.name.toLowerCase()] : undefined;
      if (!info) return r;
      return {
        ...r,
        ...(info.displayName ? { displayName: info.displayName } : {}),
        summary: info.summary,
        ...(info.group ? { collaboration: true } : {}),
      };
    })
    .sort((a, b) => rank(a) - rank(b) || (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

/** Repositórios que não devem aparecer no site nem no chat. */
const EXCLUDE = new Set([
  ...HIDDEN_REPOS,
  ...(process.env.GITHUB_EXCLUDE ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
]);

interface GhRepo {
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  topics?: string[];
  pushed_at: string;
  homepage: string | null;
  fork: boolean;
  archived: boolean;
  private: boolean;
  owner: { login: string };
}

type Fetch = typeof fetch;

function headers(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "lucasbrol-portfolio",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

export async function fetchRepos(user = GITHUB_USER, f: Fetch = fetch): Promise<RepoSummary[]> {
  const res = await f(`https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`, {
    headers: headers(),
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const repos = (await res.json()) as GhRepo[];
  return repos
    .filter((r) => !r.fork && !r.private && !EXCLUDE.has(r.name.toLowerCase()))
    .map((r) => ({
      name: r.name,
      description: r.description,
      url: r.html_url,
      language: r.language,
      topics: r.topics ?? [],
      updatedAt: r.pushed_at,
      homepage: r.homepage || null,
      owner: r.owner.login,
    }));
}

export async function fetchReadme(owner: string, repo: string, f: Fetch = fetch): Promise<string | null> {
  const res = await f(`https://api.github.com/repos/${owner}/${repo}/readme`, {
    headers: { ...headers(), Accept: "application/vnd.github.raw+json" },
  });
  if (!res.ok) return null;
  return res.text();
}

/** Limpa o README (tira imagens, badges e HTML) e limita o tamanho. */
export function cleanReadme(md: string, max = 4000): string {
  return redactHidden(md)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

/** Converte um repositório (+ README) num documento para o RAG. */
export function repoToDoc(repo: RepoSummary, readme: string | null): RawDoc {
  const kind = repo.collaboration ? "trabalho em grupo do Lucas com colegas" : "repositório do Lucas";
  const title = repo.displayName && repo.displayName !== repo.name ? `${repo.name} (${repo.displayName})` : repo.name;
  const header = [
    `# Repositório: ${title}`,
    "",
    "## Resumo",
    `${title} é um ${kind} no GitHub.`,
    repo.summary ? `Resumo: ${repo.summary.pt}` : "",
    repo.event ? `${repo.event.pt}.` : "",
    repo.description ? `Descrição no GitHub: ${repo.description}` : repo.summary ? "" : "O repositório não tem descrição.",
    repo.language ? `Linguagem principal: ${repo.language}.` : "",
    repo.topics.length ? `Tópicos: ${repo.topics.join(", ")}.` : "",
    repo.homepage ? `Site/demo: ${repo.homepage}` : "",
    `Link do repositório: ${repo.url}`,
  ]
    .filter(Boolean)
    .join("\n");
  const body = readme ? `\n\n## README de ${repo.name}\n${cleanReadme(readme)}` : "";
  return {
    id: `github:${repo.owner}/${repo.name}`,
    title: `Repositório ${repo.name}`,
    text: header + body,
    source: "github",
    url: repo.url,
  };
}
