const analyzeButton = document.getElementById("analyzeButton");
const resultText = document.getElementById("resultText");
const openOptions = document.getElementById("openOptions");

function setBusy(isBusy) {
  analyzeButton.disabled = isBusy;
  analyzeButton.textContent = isBusy ? "正在分析..." : "分析当前网页";
}

function setResult(message) {
  resultText.value = message;
}

function getActiveTab() {
  return new Promise((resolve, reject) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) {
        reject(new Error("没有找到当前活动标签页。"));
        return;
      }
      resolve(tab);
    });
  });
}

function injectContentScript(tabId) {
  return chrome.scripting.executeScript({
    target: { tabId },
    files: ["content.js"]
  });
}

function sendMessageToTab(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      const lastError = chrome.runtime.lastError;
      if (lastError) {
        reject(new Error(lastError.message));
        return;
      }

      if (!response?.ok) {
        reject(new Error(response?.error || "读取网页内容失败。"));
        return;
      }

      resolve(response.data);
    });
  });
}

async function collectCurrentPage() {
  const tab = await getActiveTab();

  if (!tab.url || !/^https?:\/\//i.test(tab.url)) {
    throw new Error("只能分析 http 或 https 网页。请切换到普通网页后再试。");
  }

  await injectContentScript(tab.id);
  return sendMessageToTab(tab.id, { type: "COLLECT_PAGE_CONTENT" });
}

function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(["deepseekApiKey"], (items) => {
      resolve(items.deepseekApiKey || "");
    });
  });
}

function buildPrompt(page) {
  return [
    "请分析下面这个网页，并用中文输出。",
    "输出格式：",
    "1. 网站简介：用 2-4 句话说明这个网站或页面是什么、主要用途是什么。",
    "2. 关键信息：用项目符号列出 5-8 条页面中最重要的信息。",
    "3. 适用人群：简要说明这个页面主要面向谁。",
    "",
    "注意：如果页面内容不足，请基于已提供内容谨慎判断，不要编造。",
    "",
    `URL: ${page.url}`,
    `标题: ${page.title}`,
    `描述: ${page.description || "无"}`,
    `关键词: ${page.keywords || "无"}`,
    `标题结构: ${page.headings.join(" | ") || "无"}`,
    `主要链接: ${page.links.map((link) => `${link.text} (${link.href})`).join(" | ") || "无"}`,
    "",
    "页面正文：",
    page.text || "无正文"
  ].join("\n");
}

async function callDeepSeek(apiKey, page) {
  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        {
          role: "system",
          content: "你是一个网页信息分析助手，擅长从网页内容中提取网站简介、用途、关键信息和目标用户。"
        },
        {
          role: "user",
          content: buildPrompt(page)
        }
      ],
      temperature: 0.2,
      max_tokens: 1200
    })
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error?.message || `DeepSeek 请求失败，状态码 ${response.status}`;
    throw new Error(message);
  }

  const content = payload?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("DeepSeek 没有返回可展示的分析结果。");
  }

  return content;
}

openOptions.addEventListener("click", (event) => {
  event.preventDefault();
  chrome.runtime.openOptionsPage();
});

analyzeButton.addEventListener("click", async () => {
  setBusy(true);
  setResult("正在读取当前网页内容...");

  try {
    const apiKey = await getApiKey();
    if (!apiKey) {
      setResult("请先点击右上角“设置”，填写 DeepSeek API Key。");
      chrome.runtime.openOptionsPage();
      return;
    }

    const page = await collectCurrentPage();
    setResult("网页内容已读取，正在请求 DeepSeek 分析...");

    const summary = await callDeepSeek(apiKey, page);
    setResult(summary);
  } catch (error) {
    setResult(error instanceof Error ? error.message : "分析失败，请稍后重试。");
  } finally {
    setBusy(false);
  }
});
