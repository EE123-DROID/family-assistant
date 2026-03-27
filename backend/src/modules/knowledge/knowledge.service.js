import { v7 as uuidv7 } from "uuid";
import { store } from "../../core/store.js";

function nowIso() {
  return new Date().toISOString();
}

function normalizeArticle(input) {
  return {
    id: input.id ?? uuidv7(),
    scene: input.scene ?? "other",
    title: input.title ?? "Article",
    content: input.content ?? "",
    tags: Array.isArray(input.tags) ? input.tags : [],
    createdAt: input.createdAt ?? nowIso(),
    updatedAt: nowIso(),
  };
}

function scoreArticle(article, query) {
  const q = query.toLowerCase();
  let score = 0;

  if (String(article.title).toLowerCase().includes(q)) score += 4;
  if (String(article.content).toLowerCase().includes(q)) score += 2;
  if ((article.tags ?? []).some((tag) => String(tag).toLowerCase().includes(q))) score += 3;
  if (String(article.scene).toLowerCase().includes(q)) score += 2;

  return score;
}

export async function listKnowledgeArticles() {
  const data = await store.read();
  return [...(data.knowledgeArticles ?? [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function createKnowledgeArticle(payload) {
  const article = normalizeArticle(payload);
  await store.update((data) => {
    data.knowledgeArticles = [article, ...(data.knowledgeArticles ?? [])];
    return data;
  });
  return article;
}

export async function searchKnowledgeArticles(query) {
  const list = await listKnowledgeArticles();
  if (!query?.trim()) {
    return list.slice(0, 10);
  }

  return list
    .map((item) => ({ item, score: scoreArticle(item, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item)
    .slice(0, 10);
}
