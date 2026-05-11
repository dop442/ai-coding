(function () {
  if (globalThis.__aiPageAnalyzerContentLoaded) {
    return;
  }

  globalThis.__aiPageAnalyzerContentLoaded = true;

  function getMetaContent(selector) {
    const element = document.querySelector(selector);
    return element?.getAttribute("content")?.trim() || "";
  }

  function normalizeText(text) {
    return text.replace(/\s+/g, " ").trim();
  }

  function collectHeadings() {
    return Array.from(document.querySelectorAll("h1, h2, h3"))
      .map((heading) => normalizeText(heading.innerText || heading.textContent || ""))
      .filter(Boolean)
      .slice(0, 30);
  }

  function collectLinks() {
    return Array.from(document.querySelectorAll("a[href]"))
      .map((link) => ({
        text: normalizeText(link.innerText || link.textContent || ""),
        href: link.href
      }))
      .filter((link) => link.text && link.href)
      .slice(0, 40);
  }

  function collectPageContent() {
    const text = normalizeText(document.body?.innerText || "");

    return {
      url: location.href,
      title: document.title || "",
      description:
        getMetaContent('meta[name="description"]') ||
        getMetaContent('meta[property="og:description"]'),
      keywords: getMetaContent('meta[name="keywords"]'),
      headings: collectHeadings(),
      links: collectLinks(),
      text: text.slice(0, 30000)
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "COLLECT_PAGE_CONTENT") {
      return false;
    }

    try {
      sendResponse({ ok: true, data: collectPageContent() });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : "Unable to collect page content."
      });
    }

    return true;
  });
})();
