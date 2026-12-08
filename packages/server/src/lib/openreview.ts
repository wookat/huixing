export interface AcademicCrossCheckResult {
  verifiedViaApi: boolean;
  source: "openreview_api" | "arxiv_api" | "crossref_api" | "openalex_api" | "none";
  matchedTitle?: string;
  extractedSummary?: string;
  paperRefMasked?: string;
}

/**
 * Live read-only academic metadata cross-verification across 4 open APIs:
 * 1. OpenReview API v2 (`openreview.net/forum?id=...`)
 * 2. arXiv Atom API (`arxiv.org/abs/...`)
 * 3. Crossref Works REST API (`doi.org/10.xxxx/...` or bare DOI)
 * 4. OpenAlex Works API (fallback for DOIs & open scholarly records)
 * Strict 4s timeout per call so slow external APIs degrade gracefully without blocking submission.
 */
export async function crossCheckAcademicUrl(urlRaw: string): Promise<AcademicCrossCheckResult> {
  const url = String(urlRaw || "").trim();
  if (!url) return { verifiedViaApi: false, source: "none" };

  // 1. OpenReview API v2
  const orMatch = url.match(/openreview\.net\/(?:forum|pdf)\?id=([A-Za-z0-9_-]{5,32})/i);
  if (orMatch?.[1]) {
    const noteId = orMatch[1];
    try {
      const res = await fetch(`https://api2.openreview.net/notes?id=${encodeURIComponent(noteId)}`, {
        headers: { accept: "application/json", "user-agent": "HuiXing-AcademicTravel/3.1" },
        signal: AbortSignal.timeout(4_000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          notes?: Array<{
            content?: {
              title?: { value?: string } | string;
              abstract?: { value?: string } | string;
            };
          }>;
        };
        const note = data.notes?.[0];
        const titleField = note?.content?.title;
        const absField = note?.content?.abstract;
        const matchedTitle = typeof titleField === "string" ? titleField : titleField?.value;
        const extractedSummary = typeof absField === "string" ? absField : absField?.value;
        if (matchedTitle) {
          return {
            verifiedViaApi: true,
            source: "openreview_api",
            matchedTitle: matchedTitle.slice(0, 180),
            extractedSummary: extractedSummary?.slice(0, 400),
            paperRefMasked: `OR:${noteId.slice(0, 4)}***${noteId.slice(-3)}`,
          };
        }
      }
    } catch {
      // Graceful fallback
    }
  }

  // 2. arXiv Export API
  const axMatch = url.match(/arxiv\.org\/(?:abs|pdf)\/(\d{4}\.\d{4,5}(?:v\d+)?)/i);
  if (axMatch?.[1]) {
    const arxivId = axMatch[1];
    try {
      const res = await fetch(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`, {
        signal: AbortSignal.timeout(4_000),
      });
      if (res.ok) {
        const xml = await res.text();
        const entryMatch = xml.match(/<entry>([\s\S]*?)<\/entry>/);
        const titleMatch = entryMatch?.[1]?.match(/<title>([\s\S]*?)<\/title>/);
        const sumMatch = entryMatch?.[1]?.match(/<summary>([\s\S]*?)<\/summary>/);
        const matchedTitle = titleMatch?.[1]?.replace(/\s+/g, " ").trim();
        const extractedSummary = sumMatch?.[1]?.replace(/\s+/g, " ").trim();
        if (matchedTitle) {
          return {
            verifiedViaApi: true,
            source: "arxiv_api",
            matchedTitle: matchedTitle.slice(0, 180),
            extractedSummary: extractedSummary?.slice(0, 400),
            paperRefMasked: `arXiv:${arxivId.slice(0, 5)}***`,
          };
        }
      }
    } catch {
      // Graceful fallback
    }
  }

  // 3. Crossref DOI API + 4. OpenAlex Works API (supports doi.org links & bare DOIs like 10.1609/aaai...)
  const doiMatch = url.match(/(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/i);
  if (doiMatch?.[1]) {
    const doi = doiMatch[1].replace(/[.,;)]+$/, "");
    try {
      const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
        headers: { accept: "application/json", "user-agent": "HuiXing-AcademicTravel/3.1 (mailto:contact@zalize.com)" },
        signal: AbortSignal.timeout(4_000),
      });
      if (res.ok) {
        const j = (await res.json()) as {
          message?: { title?: string[]; abstract?: string; "container-title"?: string[] };
        };
        const matchedTitle = j.message?.title?.[0]?.trim();
        const venue = j.message?.["container-title"]?.[0]?.trim();
        const rawAbs = j.message?.abstract?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        if (matchedTitle) {
          return {
            verifiedViaApi: true,
            source: "crossref_api",
            matchedTitle: matchedTitle.slice(0, 180),
            extractedSummary: (rawAbs || venue)?.slice(0, 400),
            paperRefMasked: `DOI:${doi.slice(0, 10)}***`,
          };
        }
      }
    } catch {
      // Fall through to OpenAlex
    }

    try {
      const res = await fetch(
        `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}?select=id,title,publication_year`,
        {
          headers: { accept: "application/json", "user-agent": "HuiXing-AcademicTravel/3.1" },
          signal: AbortSignal.timeout(4_000),
        }
      );
      if (res.ok) {
        const j = (await res.json()) as { title?: string; publication_year?: number };
        if (j.title) {
          return {
            verifiedViaApi: true,
            source: "openalex_api",
            matchedTitle: j.title.slice(0, 180),
            extractedSummary: j.publication_year ? `OpenAlex 已收录 (${j.publication_year})` : undefined,
            paperRefMasked: `DOI:${doi.slice(0, 10)}***`,
          };
        }
      }
    } catch {
      // Graceful fallback
    }
  }

  return { verifiedViaApi: false, source: "none" };
}
