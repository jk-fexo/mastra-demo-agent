import { createTool } from "@mastra/core/tools";
import { z } from "zod";

export const webSearchTool = createTool({
  id: "web-search",
  description:
    "Performs a web search (DuckDuckGo) for the given query and returns top result titles, urls and snippets.",
  inputSchema: z.object({
    query: z.string().describe("Search query"),
    topK: z.number().optional(),
  }),
  outputSchema: z.object({
    results: z.array(
      z.object({
        title: z.string(),
        url: z.string(),
        snippet: z.string(),
      })
    ),
  }),
  execute: async ({ context }) => {
    const query = context.query;
    const topK = context.topK ?? 3;

    // Use DuckDuckGo HTML endpoint
    const url = `https://duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const resp = await fetch(url, {
      headers: { "User-Agent": "mastra-agent/1.0" },
    });
    const html = await resp.text();

    // Basic extraction using regex; robust enough for small experiments
    const results: { title: string; url: string; snippet: string }[] = [];

    // Match result anchors
    const anchorRe =
      /<a[^>]+class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let match;
    while ((match = anchorRe.exec(html)) && results.length < topK) {
      let link = match[1];
      let titleHtml = match[2];
      // Strip tags from title
      const title = titleHtml.replace(/<[^>]*>/g, "").trim();

      // Try to extract snippet that follows this anchor
      // lookahead from current index for result__snippet
      const rest = html.slice(
        match.index + match[0].length,
        match.index + match[0].length + 800
      );
      const snippetRe = /<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/i;
      let snippetMatch = snippetRe.exec(rest);
      let snippet = "";
      if (snippetMatch) {
        snippet = snippetMatch[1].replace(/<[^>]*>/g, "").trim();
      } else {
        // fallback: extract small context around title in plain text
        snippet = title;
      }

      results.push({ title, url: link, snippet });
    }

    return { results };
  },
});
