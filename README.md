# AI Page Analyzer

一个 Chrome Manifest V3 插件，用于读取当前网页内容，并调用 DeepSeek 生成网页简介和关键信息总结。

## 功能

- 点击插件后读取当前浏览器网页的标题、URL、meta 描述、标题结构、主要链接和正文文本
- 在插件设置页保存 DeepSeek API Key
- 调用 DeepSeek `deepseek-chat` 模型分析页面
- 在 popup 文本框中展示中文总结

## 安装

1. 打开 Chrome，进入 `chrome://extensions/`
2. 打开右上角“开发者模式”
3. 点击“加载已解压的扩展程序”
4. 选择本目录：`chrome-ai-page-analyzer`
5. 点击插件图标，进入“设置”，填写 DeepSeek API Key

## 使用

1. 打开任意 `http` 或 `https` 网页
2. 点击插件图标
3. 点击“分析当前网页”
4. 等待结果显示在文本框中

## 说明

DeepSeek API 通常不会根据 URL 自动联网读取网页，所以插件会先在当前标签页抽取可见文本，再把结构化网页内容发送给模型分析。
