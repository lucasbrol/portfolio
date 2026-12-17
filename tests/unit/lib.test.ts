import { describe, expect, it } from "vitest";
import { chunkMarkdown, extractUrls, splitLong } from "@/lib/chunk";
import { COLLABORATIONS, PROJECTS, cleanReadme, enrichRepos, fetchRepos, redactHidden, repoToDoc } from "@/lib/github";
import type { RepoSummary } from "@/lib/types";
import { rateLimit } from "@/lib/rate-limit";
import { cosine, topK } from "@/lib/similarity";
import { geminiEmbedder, rateLimitDelayMs, tokenize } from "@/lib/embeddings";

describe("chunkMarkdown", () => {
  const md = `# Sobre o Lucas

## Onde mora
Lucas mora em Ouro Branco, MG.

## Projeto
Repositório: https://github.com/lucasbrol/x
`;
  const chunks = chunkMarkdown({ id: "k", title: "sobre", text: md, source: "knowledge" });

  it("cria um trecho por seção ##, com o título do documento como contexto", () => {
    expect(chunks).toHaveLength(2);
    expect(chunks[0].title).toBe("Sobre o Lucas > Onde mora");
    expect(chunks[0].text).toContain("Ouro Branco");
  });

  it("associa o link quando a seção cita exatamente uma URL", () => {
    expect(chunks[0].url).toBeUndefined();
    expect(chunks[1].url).toBe("https://github.com/lucasbrol/x");
  });

  it("gera ids únicos", () => {
    expect(new Set(chunks.map((c) => c.id)).size).toBe(chunks.length);
  });
});

describe("splitLong / extractUrls", () => {
  it("não corta textos curtos e divide os longos em partes <= max", () => {
    expect(splitLong("curto", 10)).toEqual(["curto"]);
    const parts = splitLong(["a".repeat(8), "b".repeat(8), "c".repeat(25)].join("\n\n"), 10);
    expect(parts.every((p) => p.length <= 10)).toBe(true);
    expect(parts.join("")).toContain("c".repeat(10));
  });

  it("extrai URLs sem pontuação final e sem duplicatas", () => {
    expect(extractUrls("veja https://a.com/x. e https://a.com/x")).toEqual(["https://a.com/x"]);
  });
});

describe("similaridade", () => {
  it("cosine: vetores iguais = 1, ortogonais = 0, zero = 0", () => {
    expect(cosine([1, 2], [1, 2])).toBeCloseTo(1);
    expect(cosine([1, 0], [0, 1])).toBe(0);
    expect(cosine([0, 0], [1, 1])).toBe(0);
    expect(() => cosine([1], [1, 2])).toThrow();
  });

  it("topK ordena por score e aplica o mínimo", () => {
    const mk = (id: string, e: number[]) => ({ id, title: id, text: id, source: "knowledge" as const, embedding: e });
    const res = topK([1, 0], [mk("a", [0, 1]), mk("b", [1, 0]), mk("c", [1, 1])], 5, 0.5);
    expect(res.map((r) => r.chunk.id)).toEqual(["b", "c"]);
  });
});

describe("tokenize", () => {
  it("normaliza acentos e caixa", () => {
    expect(tokenize("Formação em Viçosa!")).toEqual(["formacao", "vicosa"]);
  });
});

describe("github", () => {
  it("cleanReadme remove imagens, HTML e comentários", () => {
    const out = cleanReadme("<!-- x -->\n![badge](a.svg)\n<p align='center'>Olá</p>\n\n\n\nTexto");
    expect(out).not.toMatch(/badge|<p|<!--/);
    expect(out).toContain("Olá");
  });

  it("repoToDoc inclui o link e marca trabalhos em grupo", () => {
    const doc = repoToDoc(
      {
        name: "AlphaPulse",
        description: "previsão",
        url: "https://github.com/o/AlphaPulse",
        language: "Python",
        topics: [],
        updatedAt: "",
        homepage: null,
        owner: "o",
        collaboration: true,
      },
      null,
    );
    expect(doc.url).toBe("https://github.com/o/AlphaPulse");
    expect(doc.text).toContain("trabalho em grupo");
    expect(doc.text).toContain("Link do repositório: https://github.com/o/AlphaPulse");
  });

  const repo = (name: string, extra: Partial<RepoSummary> = {}): RepoSummary => ({
    name,
    description: null,
    url: `https://github.com/lucasbrol/${name}`,
    language: null,
    topics: [],
    updatedAt: "2026-01-01T00:00:00Z",
    homepage: null,
    owner: "lucasbrol",
    ...extra,
  });

  it("enrichRepos põe nome amigável, resumo em PT/EN e etiqueta de grupo", () => {
    const [labdeprog] = enrichRepos([repo("labdeprog")]);
    expect(labdeprog.displayName).toBe("LabDeProg — e-commerce");
    expect(labdeprog.summary?.pt).toContain("Django");
    expect(labdeprog.summary?.en).toContain("Django");
    expect(labdeprog.collaboration).toBe(true);
  });

  it("enrichRepos mantém repositório novo (sem texto revisado) com a descrição do GitHub, depois dos destaques e do mais recente ao mais antigo", () => {
    const out = enrichRepos([
      repo("projeto-antigo", { description: "antigo", updatedAt: "2026-01-01T00:00:00Z" }),
      repo("projeto-novo", { description: "novo", updatedAt: "2026-12-01T00:00:00Z" }),
      repo("eventhub-playwright-tests"),
    ]);
    expect(out.map((r) => r.name)).toEqual(["eventhub-playwright-tests", "projeto-novo", "projeto-antigo"]);
    expect(out[1].summary).toBeUndefined();
    expect(out[1].description).toBe("novo");
  });

  it("enrichRepos não aplica textos do Lucas a repositório de mesmo nome em outra conta", () => {
    const [other] = enrichRepos([repo("portfolio", { owner: "outra-pessoa", url: "https://github.com/outra-pessoa/portfolio" })]);
    expect(other.summary).toBeUndefined();
  });

  it("todo resumo revisado tem PT e EN curtos o bastante para o card", () => {
    for (const [name, info] of Object.entries(PROJECTS)) {
      for (const text of [info.summary.pt, info.summary.en]) {
        expect(text.length, name).toBeGreaterThan(20);
        expect(text.length, name).toBeLessThanOrEqual(260);
      }
    }
  });

  it("Sismo fica em destaque, como trabalho em grupo, e o evento vai para a base", () => {
    const sismo = enrichRepos(COLLABORATIONS).find((r) => r.displayName === "Sismo")!;
    expect(sismo.featured).toBe(true);
    expect(sismo.collaboration).toBe(true);
    expect(repoToDoc(sismo, null).text).toContain("Mostra Acadêmica");
  });

  it("repoToDoc usa o resumo revisado e o nome amigável", () => {
    const [ep] = enrichRepos([repo("eventhub-playwright-tests")]);
    const doc = repoToDoc(ep, null);
    expect(doc.text).toContain("# Repositório: eventhub-playwright-tests (EventHub — Playwright)");
    expect(doc.text).toContain("Resumo: Automação de testes");
    expect(doc.text).not.toContain("não tem descrição");
  });

  it("o projeto escondido (TCC) some do site e da base, mesmo vindo do cache ou da API", async () => {
    expect(enrichRepos([repo("ParkFinder"), repo("labdeprog")]).map((r) => r.name)).toEqual(["labdeprog"]);
    const api = [
      { name: "ParkFinder", description: "x", html_url: "u", language: null, pushed_at: "", homepage: null, fork: false, archived: false, private: false, owner: { login: "lucasbrol" } },
      { name: "labdeprog", description: null, html_url: "u2", language: null, pushed_at: "", homepage: null, fork: false, archived: false, private: false, owner: { login: "lucasbrol" } },
    ];
    const fake = (async () => new Response(JSON.stringify(api))) as unknown as typeof fetch;
    expect((await fetchRepos("lucasbrol", fake)).map((r) => r.name)).toEqual(["labdeprog"]);
    expect(Object.keys(PROJECTS)).not.toContain("parkfinder");
  });

  it("tira do README de outros repositórios as seções e linhas sobre o projeto escondido", () => {
    const md = "# Oi\nSou o Lucas.\nEstou fazendo o **ParkFinder**, meu TCC.\n### Now building: ParkFinder\nA crowdsensing app for drivers.\n<img alt=\"ParkFinder map\">\n### Stack\nPython e Playwright.";
    const out = redactHidden(md);
    expect(out).toContain("Sou o Lucas.");
    expect(out).toContain("### Stack");
    expect(out).toContain("Python e Playwright.");
    expect(out.toLowerCase()).not.toContain("parkfinder");
    expect(out).not.toContain("crowdsensing");
    expect(cleanReadme(md).toLowerCase()).not.toContain("parkfinder");
  });
});

describe("rateLimit", () => {
  it("bloqueia a (max+1)-ésima requisição na mesma janela e libera depois", () => {
    const key = `t-${Math.random()}`;
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit(key, t0 + i, 3)).toBe(true);
    expect(rateLimit(key, t0 + 10, 3)).toBe(false);
    expect(rateLimit(key, t0 + 61_000, 3)).toBe(true);
  });
});

describe("embeddings do Gemini: limite do plano gratuito (429)", () => {
  const ok = (n: number) => ({ embeddings: Array.from({ length: n }, () => ({ values: [1, 0] })) });
  const limitError = new Error('{"error":{"code":429,"status":"RESOURCE_EXHAUSTED","message":"Please retry in 12.5s."}}');

  it("reconhece o erro de limite e lê o tempo de espera sugerido", () => {
    expect(rateLimitDelayMs(limitError)).toBe(13_500);
    expect(rateLimitDelayMs(new Error("429 Too Many Requests"))).toBe(61_000);
    expect(rateLimitDelayMs(new Error("400 INVALID_ARGUMENT"))).toBeNull();
  });

  it("no build, espera e tenta de novo até dar certo", async () => {
    let calls = 0;
    const waits: number[] = [];
    const client = {
      embedContent: async ({ contents }: { contents: string[] }) => {
        calls++;
        if (calls === 2) throw limitError; // segundo lote estoura o limite uma vez
        return ok(contents.length);
      },
    };
    const e = geminiEmbedder("x", { client: client as never, retries: 3, sleep: async (ms) => void waits.push(ms) });
    const vecs = await e.embed(Array.from({ length: 113 }, (_, i) => `t${i}`), "RETRIEVAL_DOCUMENT");
    expect(vecs).toHaveLength(113);
    expect(waits).toEqual([13_500]);
    expect(calls).toBe(4); // 3 lotes + 1 nova tentativa
  });

  it("sem novas tentativas (chat), o erro sobe na hora", async () => {
    const client = { embedContent: async () => { throw limitError; } };
    const e = geminiEmbedder("x", { client: client as never });
    await expect(e.embed(["a"], "RETRIEVAL_QUERY")).rejects.toThrow("429");
  });
});
