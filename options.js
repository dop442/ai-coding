const apiKeyInput = document.getElementById("apiKey");
const saveButton = document.getElementById("saveButton");
const toggleButton = document.getElementById("toggleButton");
const statusText = document.getElementById("status");

chrome.storage.sync.get(["deepseekApiKey"], (items) => {
  apiKeyInput.value = items.deepseekApiKey || "";
});

toggleButton.addEventListener("click", () => {
  const isPassword = apiKeyInput.type === "password";
  apiKeyInput.type = isPassword ? "text" : "password";
  toggleButton.textContent = isPassword ? "隐藏" : "显示";
});

saveButton.addEventListener("click", () => {
  const deepseekApiKey = apiKeyInput.value.trim();

  chrome.storage.sync.set({ deepseekApiKey }, () => {
    statusText.textContent = deepseekApiKey ? "设置已保存。" : "API Key 已清空。";
    window.setTimeout(() => {
      statusText.textContent = "";
    }, 1800);
  });
});
