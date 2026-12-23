// 黄果短剧模块（上游 Lsp-nb/FnHG 的站点 API，guoapp 契约）
// 上游更新时只更新本模块，fnStream 经订阅 24h 自动更新，不重打 FPK。
const HOSTS = ["huangguoai.com", "www.huangguoai.com", "huangguoai.pages.dev"];
const CATS = [
  { id: "ai-duanju", name: "AI成人短剧" },
  { id: "ai-manju", name: "AI成人漫剧" },
  { id: "original", name: "黄果原创" },
];

function get(path) {
  for (const h of HOSTS) {
    try {
      const r = host.fetch({ url: "https://" + h + path, timeoutMs: 15000, userAgent: "Mozilla/5.0" });
      const j = typeof r === "string" ? JSON.parse(r)
        : JSON.parse(r.body || r.text || "{}");
      if (j && j.data !== undefined) return j.data;
    } catch (e) { /* 试下一个域名 */ }
  }
  return null;
}

function items(data) {
  const rows = Array.isArray(data) ? data : (data && data.items) || [];
  return rows.filter((r) => r && r.id).map((r) => ({
    id: String(r.id),
    title: String(r.title || r.name || ""),
    cover: String(r.cover || r.poster || ""),
    remarks: String(r.remarks || ""),
    overview: String(r.description || r.desc || ""),
  }));
}

function categories() { return CATS; }

function catalogPage(page, category) {
  const slug = (category && category.id) || category || "ai-duanju";
  return { items: items(get("/api/videos/category/" + slug + "?page=" + (page || 1))) };
}

function search(page, query) {
  return { items: items(get("/api/search?q=" + encodeURIComponent(query || "") + "&page=" + (page || 1))) };
}

function detail(sourceId) {
  const d = get("/api/videos/" + sourceId) || {};
  const eps = (d.episodes || []).map((e, i) => ({
    id: String(e.id || e.episode || i + 1),
    title: String(e.title || ("第" + (i + 1) + "集")),
  }));
  return {
    drama: { id: String(sourceId), title: String(d.title || d.name || ""),
             cover: String(d.cover || d.poster || "") },
    chapters: eps.length ? eps : [{ id: "1", title: "第1集" }],
  };
}

function resolveMedia(task) {
  const vid = task && (task.sourceId || task.id);
  const ep = (task && (task.chapterId || task.episode)) || 1;
  const d = get("/api/videos/" + vid + "/episodes/" + ep + "/playback")
         || get("/api/videos/" + vid + "/playback") || {};
  return { url: String(d.url || "") };
}

module.exports = { categories, catalogPage, search, detail, resolveMedia };
