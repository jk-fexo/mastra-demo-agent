import fetch from "node-fetch";

(async function () {
  const query = "motor insurance policy exclusions theft India";
  const url = `https://duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const resp = await fetch(url, {
    headers: { "User-Agent": "mastra-agent/1.0" },
  });
  const html = await resp.text();

  const results = [];
  const anchorRe =
    /<a[^>]+class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRe.exec(html)) && results.length < 5) {
    let link = match[1];
    let titleHtml = match[2];
    const title = titleHtml.replace(/<[^>]*>/g, "").trim();

    const rest = html.slice(
      match.index + match[0].length,
      match.index + match[0].length + 800
    );
    const snippetRe =
      /<div[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/div>/i;
    let snippetMatch = snippetRe.exec(rest);
    let snippet = "";
    if (snippetMatch) {
      snippet = snippetMatch[1].replace(/<[^>]*>/g, "").trim();
    } else {
      snippet = title;
    }

    results.push({ title, url: link, snippet });
  }

  console.log("Results:", results);
})();
