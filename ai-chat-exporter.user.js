// ==UserScript==
// @name         AIAA5050 AI Chat Exporter
// @namespace    lycs-aiaa5050-ai-chat-exporter
// @version      1.3.10
// @description  Export selected AI chat messages to a standalone HTML file.
// @author       Yucheng LIU
// @license      AGPL-3.0-or-later
// @match        https://chat.deepseek.com/a/chat/s/*
// @match        https://chat.deepseek.com/share/*
// @match        https://chat.qwen.ai/c/*
// @match        https://www.qianwen.com/chat/
// @match        https://www.qianwen.com/chat/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      *
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  const UI_ID = 'aice-root';
  const MAX_PICK_DEPTH = 14;

  const EXPORT_CSS = `
:root { color-scheme: light; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: #f7f8fa;
  color: #1f2328;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 15px;
  line-height: 1.65;
}
a { color: #2563eb; text-decoration: underline; text-underline-offset: 2px; }
.toc-panel {
  position: fixed;
  inset: 0 auto 0 0;
  width: 280px;
  height: 100vh;
  overflow: auto;
  padding: 30px 20px;
  background: #ffffff;
  border-right: 1px solid #e5e7eb;
}
.toc-panel h2 {
  margin: 0 0 12px;
  color: #6b7280;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .12em;
  text-transform: uppercase;
}
.toc-panel ul { list-style: none; margin: 0; padding: 0; }
.toc-item { margin: 0 0 4px; font-size: 13px; line-height: 1.45; }
.toc-item a {
  display: block;
  padding: 6px 8px;
  border-radius: 7px;
  color: #4b5563;
  text-decoration: none;
  overflow-wrap: anywhere;
}
.toc-item a:hover { background: #f3f4f6; color: #111827; }
.header-bar { margin-left: 280px; padding: 34px 40px 18px; }
.header-content { max-width: 900px; margin: 0 auto; }
.header-top { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.header-text h1 { margin: 0; font-size: 25px; line-height: 1.25; letter-spacing: -.02em; }
.header-meta { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 10px; color: #6b7280; font-size: 13px; }
.platform-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px 5px 6px;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  background: #fff;
  color: #374151;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.platform-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}
.chat-container { margin-left: 280px; padding: 8px 40px 60px; }
.message { max-width: 900px; margin: 0 auto 22px; }
.message .toc-heading {
  margin: 0 0 8px;
  color: #9ca3af;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: .01em;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.message-body {
  padding: 18px 20px;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(15, 23, 42, .04);
}
.message.user .message-body { border-color: #dbe7ff; background: #eef4ff; }
.message-content {
  font-size: 15px;
  line-height: 1.7;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.message-content.plain-text { white-space: pre-wrap; }
.message-content > :first-child { margin-top: 0; }
.message-content > :last-child { margin-bottom: 0; }
.message-content p { margin: 0 0 .9em; }
.message-content .ds-markdown-paragraph,
.message-content .qwen-markdown-paragraph,
.message-content .qk-md-paragraph { margin: 0 0 .9em; }
.message-content .qwen-markdown-code,
.message-content .qwen-markdown-code-body,
.message-content .qk-md-code { white-space: pre; overflow: auto; }
.message-content .qwen-markdown-code-body,
.message-content .qk-md-code {
  padding: 14px 16px;
  border-radius: 10px;
  background: #0f172a;
  color: #e2e8f0;
  font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", Menlo, monospace;
  font-size: .86em;
}
.message-content h1, .message-content h2, .message-content h3,
.message-content h4, .message-content h5, .message-content h6 {
  margin: 1.35em 0 .55em;
  line-height: 1.3;
}
.message-content h1 { font-size: 1.5em; }
.message-content h2 { font-size: 1.3em; }
.message-content h3 { font-size: 1.14em; }
.message-content h4, .message-content h5, .message-content h6 { font-size: 1em; }
.message-content ul, .message-content ol { margin: .7em 0; padding-left: 1.7em; }
.message-content li { margin: .25em 0; }
.message-content pre {
  margin: .9em 0;
  padding: 14px 16px;
  border-radius: 10px;
  background: #0f172a;
  color: #e2e8f0;
  overflow: auto;
  white-space: pre;
}
.message-content code {
  padding: .12em .35em;
  border-radius: 4px;
  background: #f1f5f9;
  font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", Menlo, monospace;
  font-size: .88em;
}
.message-content pre code { padding: 0; background: none; color: inherit; font-size: .86em; }
.message-content table {
  display: block;
  width: 100%;
  margin: 1em 0;
  border-collapse: collapse;
  overflow-x: auto;
}
.message-content th, .message-content td {
  padding: .5em .7em;
  border: 1px solid #e2e8f0;
  text-align: left;
  vertical-align: top;
}
.message-content th { background: #f8fafc; font-weight: 600; }
.message-content blockquote {
  margin: 1em 0;
  padding: .1em 0 .1em 1em;
  border-left: 3px solid #cbd5e1;
  color: #475569;
}
.message-content hr { margin: 1.4em 0; border: 0; border-top: 1px solid #e2e8f0; }
.message-content img, .message-content video {
  max-width: 100%;
  height: auto;
  border-radius: 9px;
}
.message-content .video-export {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 10px 0;
}
.message-content img.video-preface { max-height: 360px; width: auto; }
.message-content img.video-preview { max-height: 360px; width: auto; }
.message-content video.video-original { max-height: 480px; width: auto; }
.message-content audio { max-width: 100%; }
.message-content .task-checkbox { margin-right: .3em; }
.message-content .attachment-gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
.message-content .attachment-gallery img { max-height: 360px; width: auto; }
.message-content .file-attachments {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 12px;
}
.message-content .file-attachment {
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 9px;
  background: #f8fafc;
}
.message-content .file-attachment-name {
  color: #334155;
  font-size: 13px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.message-content .file-attachment-meta { margin-top: 2px; color: #6b7280; font-size: 12px; }
.message-content .file-attachment-content {
  max-height: 520px;
  margin: 8px 0 0;
  padding: 10px;
  overflow: auto;
  border: 1px solid #e2e8f0;
  border-radius: 7px;
  background: #fff;
  color: #1f2328;
  font-size: 13px;
  line-height: 1.55;
  white-space: pre-wrap;
}
.message-content .file-attachment-download { display: inline-block; margin-top: 8px; font-size: 13px; }
body.theme-dark .message-content .file-attachment { background: #1f242e; border-color: #334155; }
body.theme-dark .message-content .file-attachment-name { color: #e5e7eb; }
body.theme-dark .message-content .file-attachment-meta { color: #9ca3af; }
body.theme-dark .message-content .file-attachment-content {
  background: #171a21;
  border-color: #334155;
  color: #e5e7eb;
}
.footer-bar {
  margin-left: 280px;
  padding: 0 40px 36px;
  color: #9ca3af;
  font-size: 12px;
  text-align: center;
}
.footer-bar a { color: #6b7280; }
body.theme-dark { color-scheme: dark; background: #0f1115; color: #e5e7eb; }
body.theme-dark .toc-panel { background: #12141a; border-color: #252836; }
body.theme-dark .toc-panel h2 { color: #8b8b9e; }
body.theme-dark .toc-item a { color: #a1a1b5; }
body.theme-dark .toc-item a:hover { background: #1c1f2a; color: #fff; }
body.theme-dark .header-meta { color: #9ca3af; }
body.theme-dark .platform-badge { background: #171a21; border-color: #2a2e3a; color: #d1d5db; }
body.theme-dark .message .toc-heading { color: #8b8b9e; }
body.theme-dark .message-body { background: #171a21; border-color: #252836; box-shadow: none; }
body.theme-dark .message.user .message-body { background: #172033; border-color: #243452; }
body.theme-dark .message-content a { color: #93c5fd; }
body.theme-dark .message-content code { background: #262b36; }
body.theme-dark .message-content th, body.theme-dark .message-content td { border-color: #334155; }
body.theme-dark .message-content th { background: #1f2937; }
body.theme-dark .message-content blockquote { border-color: #475569; color: #cbd5e1; }
body.theme-dark .message-content hr { border-color: #334155; }
body.theme-dark .footer-bar { color: #6b7280; }
body.theme-compact .toc-panel { display: none; }
body.theme-compact .header-bar, body.theme-compact .chat-container, body.theme-compact .footer-bar { margin-left: 0; }
body.theme-compact .header-bar { padding-top: 24px; }
body.theme-compact .message { max-width: 780px; margin-bottom: 12px; }
body.theme-compact .message-body { padding: 12px 14px; border-radius: 10px; }
body.theme-compact .message-content { font-size: 14px; line-height: 1.6; }
@media (max-width: 1100px) {
  .toc-panel { position: static; width: auto; height: auto; max-height: 40vh; border-right: 0; border-bottom: 1px solid #e5e7eb; }
  body.theme-dark .toc-panel { border-bottom-color: #252836; }
  .header-bar, .chat-container, .footer-bar { margin-left: 0; }
  .header-bar { padding: 22px 20px 14px; }
  .chat-container { padding: 8px 20px 40px; }
  .footer-bar { padding: 0 20px 28px; }
}
@media print {
  .toc-panel, .footer-bar { display: none !important; }
  .header-bar, .chat-container { margin-left: 0 !important; padding-left: 0 !important; padding-right: 0 !important; }
  body { background: #fff !important; color: #000 !important; }
  .message { break-inside: avoid; page-break-inside: avoid; }
  .message-body { box-shadow: none !important; }
}
`;

  const MODAL_CSS = `
:host { all: initial; }
*, *::before, *::after { box-sizing: border-box; }
.hidden { display: none !important; }
.msg-list.hidden { display: none; }
.fab {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 2147483647;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 11px 17px;
  border: 1px solid rgba(255, 255, 255, .14);
  border-radius: 999px;
  background: #1f2937;
  color: #fff;
  font: 600 13px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans SC", sans-serif;
  box-shadow: 0 10px 30px rgba(0, 0, 0, .28);
  cursor: pointer;
}
.fab:hover { background: #111827; }
.fab:focus-visible { outline: 2px solid #34d399; outline-offset: 3px; }
.fab svg { width: 16px; height: 16px; flex: 0 0 auto; }
.overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(3, 7, 18, .58);
  backdrop-filter: blur(2px);
  font: 400 13px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans SC", sans-serif;
  color: #e5e7eb;
}
.overlay.hidden { display: none; }
.modal {
  display: flex;
  flex-direction: column;
  width: min(980px, 100%);
  max-height: min(88vh, 920px);
  overflow: hidden;
  border: 1px solid #2c2c3c;
  border-radius: 16px;
  background: #171722;
  box-shadow: 0 28px 90px rgba(0, 0, 0, .48);
}
.modal-header, .toolbar, .settings, .modal-footer { flex: 0 0 auto; }
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px 16px;
}
.header-main { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; min-width: 0; }
.modal-header h2 { margin: 0; color: #f8fafc; font-size: 19px; line-height: 1.3; font-weight: 700; }
.count { color: #9ca3af; font-size: 13px; white-space: nowrap; }
.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid #343446;
  border-radius: 9px;
  background: #1d1d29;
  color: #cbd5e1;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}
.icon-btn:hover { background: #262635; color: #fff; }
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 0 20px 14px;
}
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 32px;
  padding: 6px 11px;
  border: 1px solid #343446;
  border-radius: 8px;
  background: #1d1d29;
  color: #dbe3ef;
  font: 500 12.5px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans SC", sans-serif;
  white-space: nowrap;
  cursor: pointer;
}
.btn:hover { background: #262635; border-color: #44445a; color: #fff; }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.btn.primary { border-color: #10b981; background: #10b981; color: #fff; font-weight: 700; }
.btn.primary:hover { border-color: #34d399; background: #34d399; }
.btn.ghost { border-color: transparent; background: transparent; color: #a5b4fc; }
.settings {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 0 20px 16px;
  border-bottom: 1px solid #2a2a3a;
}
.settings label { display: inline-flex; align-items: center; gap: 7px; color: #aeb4c2; font-size: 12.5px; }
.settings select, .settings input[type="text"] {
  height: 32px;
  padding: 0 9px;
  border: 1px solid #343446;
  border-radius: 8px;
  background: #11111a;
  color: #e5e7eb;
  font: 400 12.5px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans SC", sans-serif;
}
.settings input[type="text"] { min-width: 230px; flex: 1 1 260px; }
.settings input[type="checkbox"] { width: 15px; height: 15px; accent-color: #10b981; }
.settings .title-label { flex: 1 1 280px; min-width: 220px; }
.settings .title-label input { width: 100%; }
.list-wrap { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; }
.table-head, .msg-row {
  display: grid;
  grid-template-columns: 40px 52px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 10px 20px;
}
.table-head {
  border-bottom: 1px solid #2a2a3a;
  color: #8b8b9e;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: .1em;
  text-transform: uppercase;
}
.msg-list { flex: 1 1 auto; min-height: 0; overflow: auto; }
.msg-row { border-bottom: 1px solid #232332; cursor: pointer; }
.msg-row:hover { background: #1e1e2b; }
.msg-row.selected { background: #1a1d24; }
.msg-row.selected:hover { background: #20242d; }
.checkbox { width: 16px; height: 16px; margin: 0; accent-color: #10b981; cursor: pointer; }
.role-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 24px;
  border-radius: 7px;
  font-size: 11px;
  font-weight: 800;
}
.role-badge.user { background: #0f3d33; color: #34d399; }
.role-badge.assistant { background: #252352; color: #a5b4fc; }
.preview {
  min-width: 0;
  overflow: hidden;
  color: #cbd5e1;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.empty {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 46px 20px;
  color: #9ca3af;
  text-align: center;
}
.empty.hidden { display: none; }
.empty strong { color: #e5e7eb; font-size: 14px; }
.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 20px;
  border-top: 1px solid #2a2a3a;
  background: #14141d;
}
.selected-count { color: #9ca3af; font-size: 13px; }
.export { min-width: 190px; }
.pick-banner {
  position: fixed;
  top: 18px;
  left: 50%;
  z-index: 2147483647;
  display: flex;
  align-items: center;
  gap: 14px;
  max-width: min(760px, calc(100vw - 32px));
  padding: 11px 13px 11px 16px;
  border: 1px solid #2c6e57;
  border-radius: 12px;
  background: #10231d;
  color: #d1fae5;
  font: 500 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans SC", sans-serif;
  box-shadow: 0 14px 48px rgba(0, 0, 0, .34);
  transform: translateX(-50%);
}
.pick-banner.hidden { display: none; }
.pick-banner .btn { flex: 0 0 auto; }
.pick-banner:not(.hidden) ~ .toast { top: 78px; }
.toast {
  position: fixed;
  top: 18px;
  left: 50%;
  z-index: 2147483647;
  max-width: min(620px, calc(100vw - 32px));
  padding: 10px 15px;
  border: 1px solid #343446;
  border-radius: 10px;
  background: #111827;
  color: #f8fafc;
  font: 500 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans SC", sans-serif;
  box-shadow: 0 12px 36px rgba(0, 0, 0, .3);
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, -8px);
  transition: opacity .18s ease, transform .18s ease;
}
.toast.show { opacity: 1; transform: translate(-50%, 0); }
@media (max-width: 720px) {
  .overlay { padding: 0; }
  .modal { width: 100%; max-height: 100vh; height: 100vh; border: 0; border-radius: 0; }
  .table-head, .msg-row { grid-template-columns: 34px 44px minmax(0, 1fr); padding-left: 14px; padding-right: 14px; }
  .modal-header, .toolbar, .settings, .modal-footer { padding-left: 14px; padding-right: 14px; }
  .modal-footer { flex-wrap: wrap; }
  .export { width: 100%; }
}
`;

  const UI_HTML = `
<style>${MODAL_CSS}</style>
<button class="fab" type="button" title="Export chat (Alt+Shift+E)">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="7 10 12 15 17 10"></polyline>
    <line x1="12" y1="15" x2="12" y2="3"></line>
  </svg>
  <span>Export Chat</span>
</button>
<div class="overlay hidden" role="dialog" aria-modal="true" aria-labelledby="aice-title">
  <div class="modal">
    <div class="modal-header">
      <div class="header-main">
        <h2 id="aice-title">Select messages to export</h2>
        <span class="count">0 messages in total</span>
      </div>
      <button class="icon-btn close" type="button" aria-label="Close">&times;</button>
    </div>
    <div class="toolbar">
      <button class="btn" type="button" data-action="all">Select All</button>
      <button class="btn" type="button" data-action="none">Select None</button>
      <button class="btn" type="button" data-action="invert">Invert Selection</button>
      <button class="btn" type="button" data-action="questions">Select Questions</button>
      <button class="btn" type="button" data-action="answers">Select Answers</button>
      <button class="btn ghost" type="button" data-action="pick">Pick on page</button>
      <button class="btn" type="button" data-action="refresh">Refresh</button>
    </div>
    <div class="settings">
      <label>Export Format
        <select class="format">
          <option value="html">HTML</option>
        </select>
      </label>
      <label>Style
        <select class="style">
          <option value="default">Default</option>
          <option value="dark">Dark</option>
          <option value="compact">Compact</option>
        </select>
      </label>
      <label class="embed">
        <input type="checkbox" class="embed-check" checked>
        Embed images
      </label>
      <label class="title-label">Title
        <input type="text" class="title-input" maxlength="120" placeholder="Conversation title">
      </label>
    </div>
    <div class="table-head"><span></span><span>Role</span><span>Preview</span></div>
    <div class="list-wrap">
      <div class="msg-list" role="listbox" aria-multiselectable="true"></div>
      <div class="empty hidden">
        <strong>No messages detected</strong>
        <span>Try opening a conversation first, then press Refresh, or use Pick on page.</span>
        <button class="btn" type="button" data-action="pick">Pick on page</button>
      </div>
    </div>
    <div class="modal-footer">
      <span class="selected-count">Selected 0 / 0 messages</span>
      <button class="btn primary export" type="button" disabled>Export Selected (0 messages)</button>
    </div>
  </div>
</div>
<div class="pick-banner hidden">
  <span>Click a message bubble to select the conversation. Press Esc to cancel.</span>
  <button class="btn" type="button" data-action="cancel-pick">Cancel</button>
</div>
<div class="toast" role="status" aria-live="polite"></div>
`;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function normalizeText(value) {
    return String(value || '')
      .replace(/\uFEFF/g, '')
      .replace(/\u200B/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function truncate(value, max) {
    const text = String(value || '');
    const chars = Array.from(text);
    if (chars.length <= max) return text;
    return `${chars.slice(0, Math.max(0, max - 1)).join('').trimEnd()}…`;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeFilename(value) {
    const cleaned = String(value || '')
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^\.+|\.+$/g, '');
    return Array.from(cleaned).slice(0, 100).join('') || 'AI Chat Export';
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function formatClock(date) {
    return `${date.getFullYear()}/${pad2(date.getMonth() + 1)}/${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
  }

  function formatFileStamp(date) {
    return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}_${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`;
  }

  function toAbsoluteUrl(value, base) {
    if (!value) return value;
    const text = String(value).trim();
    if (!text) return text;
    if (/^(javascript:|vbscript:)/i.test(text)) return '';
    if (/^(data:|blob:|mailto:|tel:)/i.test(text)) return text;
    try {
      return new URL(text, base || location.href).href;
    } catch {
      return text;
    }
  }

  function classText(el) {
    if (!el) return '';
    const cls = typeof el.className === 'string' ? el.className : '';
    return `${cls} ${el.id || ''}`;
  }

  function isInChrome(el) {
    return !!el.closest('aside, nav, header, [id*="sidebar" i], [data-testid*="sidebar" i], [class~="sidebar"], [class^="sidebar-"], [class*=" sidebar-"]');
  }

  function elementBackgroundSource(el) {
    if (!el || el.nodeType !== 1) return '';
    if (/^(IMG|VIDEO|AUDIO|CANVAS|SOURCE|PICTURE)$/.test(el.tagName)) return '';
    const inline = el.style && el.style.backgroundImage ? el.style.backgroundImage : '';
    const label = `${el.getAttribute('role') || ''} ${el.getAttribute('aria-label') || ''}`;
    const classHint = /image|img|photo|picture|thumb|preview|media|poster|cover/i.test(classText(el))
      || /img|image|photo|picture/i.test(label);
    let value = inline;
    if (!value && classHint && typeof getComputedStyle === 'function') {
      try {
        value = getComputedStyle(el).backgroundImage || '';
      } catch {
        value = '';
      }
    }
    if (!value || /^(none|initial|inherit)$/i.test(value.trim()) || /gradient/i.test(value)) return '';
    const match = /url\((['"]?)([^'")]+)\1\)/i.exec(value);
    return match ? match[2].trim() : '';
  }

  function hasMedia(el) {
    if (!el || !el.querySelector) return false;
    if (el.matches && el.matches(FILE_ATTACHMENT_SELECTOR)) return true;
    if (el.querySelector(FILE_ATTACHMENT_SELECTOR)) return true;
    if (el.querySelector('img, video, audio, canvas, picture, [style*="background-image"]')) return true;
    const candidates = el.querySelectorAll('[class*="image"], [class*="img"], [class*="thumb"], [class*="preview"]');
    for (const candidate of candidates) {
      if (elementBackgroundSource(candidate)) return true;
    }
    return false;
  }

  function markerRolesIn(el, adapter) {
    const roles = new Set();
    for (const rule of adapter.markerRules || []) {
      if (el.matches && el.matches(rule.selector) && !isInChrome(el)) roles.add(rule.role || 'message');
      for (const marker of el.querySelectorAll(rule.selector)) {
        if (!isInChrome(marker)) roles.add(rule.role || 'message');
      }
    }
    return roles;
  }

  function findMessageWrapper(el, adapter) {
    if (!el) return el;
    const selectors = [
      '.ds-message',
      '[data-virtual-list-item-key]',
      '.chat-round',
      '[class*="message-row"]',
      '[class*="message-item"]',
      '[class*="chat-message"]'
    ];
    for (const selector of selectors) {
      let found = null;
      try {
        found = el.closest(selector);
      } catch {
        found = null;
      }
      if (found && !isInChrome(found) && markerRolesIn(found, adapter).size <= 1) return found;
    }
    return el;
  }

  function compareDocumentOrder(a, b) {
    if (a === b) return 0;
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  }

  function isNoticeText(text) {
    const value = normalizeText(text);
    if (!value) return false;
    return /(this shared conversation is generated by ai|shared conversation.*generated by ai|内容由\s*ai\s*生成|本对话由.*生成|该内容由.*ai.*生成)/i.test(value);
  }

  function isJunkMessage(text) {
    const value = normalizeText(text);
    return /^(copy|edit|share|like|dislike|regenerate|retry|复制|编辑|分享|重新生成|重新回答|点赞|点踩)$/i.test(value);
  }

  function firstSrcFromSrcset(value) {
    if (!value) return '';
    const first = String(value).split(',')[0].trim();
    return first.split(/\s+/)[0] || '';
  }

  function isPlaceholderImageSource(value) {
    const text = String(value || '').trim();
    if (!text) return true;
    if (/^data:image\/gif;base64,R0lGOD/i.test(text)) return true;
    if (/^data:image\/(?:gif|png);base64,[A-Za-z0-9+/=]{0,96}$/i.test(text)) return true;
    return false;
  }

  function imageSource(img) {
    if (!img) return '';
    const current = img.currentSrc || img.src || '';
    const lazy = img.getAttribute('data-src') || img.getAttribute('data-original')
      || img.getAttribute('data-lazy-src') || img.getAttribute('data-actualsrc')
      || firstSrcFromSrcset(img.getAttribute('data-srcset'))
      || firstSrcFromSrcset(img.getAttribute('srcset'));
    const width = img.naturalWidth || 0;
    const height = img.naturalHeight || 0;
    const tiny = width > 0 && width <= 32 && height > 0 && height <= 32;
    if (lazy && (isPlaceholderImageSource(current) || tiny)) return lazy;
    if (current) return current;
    return lazy || '';
  }

  function canvasDataUrl(canvas) {
    try {
      const dataUrl = canvas && canvas.toDataURL ? canvas.toDataURL('image/png') : '';
      if (/^data:image\/[a-z]+;base64,/i.test(dataUrl) && dataUrl.length > 64) return dataUrl;
    } catch {
      return '';
    }
    return '';
  }

  function loadedImageDataUrl(img) {
    try {
      const width = img && (img.naturalWidth || img.width || 0);
      const height = img && (img.naturalHeight || img.height || 0);
      if (!width || !height) return '';
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) return '';
      context.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/png');
      return /^data:image\//i.test(dataUrl) ? dataUrl : '';
    } catch {
      return '';
    }
  }

  function detectAdapter() {
    const host = location.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'chat.deepseek.com') return ADAPTERS.deepseek;
    if (host === 'chat.qwen.ai') return ADAPTERS.qwen;
    if (host === 'qianwen.com') return ADAPTERS.qianwen;
    return ADAPTERS.generic;
  }

  function extractDeepSeekRoot(root) {
    if (!root || !root.isConnected) return [];
    const out = [];
    const user = root.matches('.fbb737a4') ? root : root.querySelector('.fbb737a4');
    if (user) {
      const content = user.querySelector('.ds-collapsible-text') || user;
      const message = makeMessage('user', content, root, ADAPTERS.deepseek);
      if (message) out.push(message);
    }
    const assistant = root.matches('.ds-assistant-message-main-content')
      ? root
      : (root.querySelector('.ds-assistant-message-main-content') || root.querySelector('.ds-markdown'));
    if (assistant && !assistant.closest('.ds-think-content') && (!user || !user.contains(assistant))) {
      const message = makeMessage('assistant', assistant, root, ADAPTERS.deepseek);
      if (message) out.push(message);
    }
    if (!out.length && (hasMedia(root) || hasUploadedFileRecords(root))) {
      const content = root.querySelector('.ds-collapsible-text') || root;
      const message = makeMessage('user', content, root, ADAPTERS.deepseek);
      if (message) out.push(message);
    }
    return out;
  }

  function extractQwenRoot(root) {
    if (!root || !root.isConnected) return [];
    const out = [];

    const markerRole = root.matches('.response-message-content')
      ? 'assistant'
      : (root.matches('.chat-user-message') || root.matches('.chat-user-message-container') ? 'user' : null);

    if (markerRole === 'user') {
      const content = root.querySelector('.chat-user-message') || root.querySelector('.chat-user-message-wrapper') || root;
      const message = makeMessage('user', content, root, ADAPTERS.qwen);
      if (message) out.push(message);
      return out;
    }
    if (markerRole === 'assistant') {
      const content = root.querySelector('.qwen-markdown') || root;
      const message = makeMessage('assistant', content, root, ADAPTERS.qwen);
      if (message) out.push(message);
      return out;
    }

    const isUser = /qwen-chat-message-user/.test(classText(root))
      || !!root.querySelector('.chat-user-message, .chat-user-message-wrapper, .chat-user-message-container');
    const isAssistant = /qwen-chat-message-assistant/.test(classText(root)) || !!root.querySelector('.response-message-content');

    if (isUser) {
      const content = root.querySelector('.chat-user-message')
        || root.querySelector('.chat-user-message-wrapper')
        || root.querySelector('.chat-user-message-container');
      if (content) {
        const message = makeMessage('user', content, root, ADAPTERS.qwen);
        if (message) out.push(message);
      }
    }
    if (isAssistant) {
      const content = root.querySelector('.response-message-content')
        || root.querySelector('.qwen-markdown')
        || findFirstContent(root, ['.markdown-body', '[class*="markdown"]']);
      if (content) {
        const message = makeMessage('assistant', content, root, ADAPTERS.qwen);
        if (message) out.push(message);
      }
    }
    if (!out.length) {
      const content = findBestContent(root, ADAPTERS.qwen.contentSelectors);
      if (content) {
        const role = detectRole(root, ADAPTERS.qwen) || (isUser ? 'user' : 'assistant');
        const message = makeMessage(role, content, root, ADAPTERS.qwen);
        if (message) out.push(message);
      }
    }
    return out;
  }

  function extractQianwenRoot(root) {
    if (!root || !root.isConnected) return [];
    const out = [];

    if (root.matches('.chat-question-card-wrap') || root.matches('.chat-question-wrap')) {
      const content = root.querySelector('.question-text-card') || root;
      const message = makeMessage('user', content, root, ADAPTERS.qianwen);
      if (message) out.push(message);
      return out;
    }

    const answerCardSelector = '.answer-common-card, .answerItem, [class*="answer-card"], [class*="answer-item"]';
    if (root.matches(answerCardSelector) || root.matches('.chat-answers-card-wrap')) {
      const content = root.matches(answerCardSelector)
        ? root
        : (root.querySelector(answerCardSelector) || root);
      const message = makeMessage('assistant', content, root, ADAPTERS.qianwen);
      if (message) out.push(message);
      return out;
    }

    const question = root.querySelector('.chat-question-card-wrap, .chat-question-wrap');
    if (question) out.push(...extractQianwenRoot(question));
    for (const answer of Array.from(root.querySelectorAll(answerCardSelector))) {
      out.push(...extractQianwenRoot(answer));
    }
    return out;
  }

  function extractGenericRoot(root, adapter) {
    if (!root || !root.isConnected) return [];
    const content = findBestContent(root, adapter.contentSelectors);
    if (!content) {
      if (!hasUploadedFileRecords(root)) return [];
      const role = detectRole(root, adapter) || 'user';
      const message = makeMessage(role, root, root, adapter);
      return message ? [message] : [];
    }
    const role = detectRole(root, adapter) || (root.querySelector('.fbb737a4, .chat-user-message, .chat-question-card-wrap') ? 'user' : 'assistant');
    const message = makeMessage(role, content, root, adapter);
    return message ? [message] : [];
  }

  function findFirstContent(root, selectors) {
    for (const selector of selectors || []) {
      const el = root.querySelector(selector);
      if (el) return el;
    }
    return null;
  }

  function findBestContent(root, selectors) {
    let best = null;
    let bestLength = -1;
    for (const selector of selectors || []) {
      for (const el of Array.from(root.querySelectorAll(selector))) {
        if (!el.isConnected || isInChrome(el)) continue;
        const length = normalizeText(el.innerText || el.textContent || '').length;
        if (length > bestLength) {
          best = el;
          bestLength = length;
        }
      }
    }
    if (!best) {
      const textLength = normalizeText(root.innerText || root.textContent || '').length;
      if (textLength >= 2 && !hasMedia(root)) return null;
      best = root;
    }
    return best;
  }

  function detectRole(el, adapter) {
    const nodes = [];
    let node = el;
    for (let i = 0; node && i < 10; i += 1) {
      nodes.push(node);
      node = node.parentElement;
    }

    for (const current of nodes) {
      const attrs = [
        current.getAttribute('data-role'),
        current.getAttribute('data-author'),
        current.getAttribute('data-sender'),
        current.getAttribute('data-from'),
        current.getAttribute('data-message-role'),
        current.getAttribute('data-speaker'),
        current.getAttribute('data-type'),
        current.getAttribute('aria-label')
      ].filter(Boolean).join(' ');
      const attrText = attrs.toLowerCase();
      if (/(^|[\s_-])(user|human|question|query|prompt|me|self)([\s_-]|$)/i.test(attrText)) return 'user';
      if (/(^|[\s_-])(assistant|bot|answer|response|reply|model|agent)([\s_-]|$)/i.test(attrText)) return 'assistant';

      const tokens = classText(current).toLowerCase().split(/[\s_]+/).filter(Boolean);
      if (tokens.some((token) => /^(user|human|question|query|prompt|mine|self|me)$/.test(token))) return 'user';
      if (tokens.some((token) => /^(assistant|bot|answer|response|reply|model|agent|ai)$/.test(token))) return 'assistant';
      if (tokens.some((token) => /(^|-)(user|question|query)(-|$)/.test(token))) return 'user';
      if (tokens.some((token) => /(^|-)(assistant|bot|answer|response|reply|model)(-|$)/.test(token))) return 'assistant';

      const avatar = current.querySelector('img[alt], img[title]');
      if (avatar) {
        const label = `${avatar.getAttribute('alt') || ''} ${avatar.getAttribute('title') || ''}`.toLowerCase();
        if (/\b(user|you|human|user avatar)\b/.test(label)) return 'user';
        if (/\b(assistant|bot|ai|qwen|deepseek|tongyi)\b/.test(label)) return 'assistant';
      }

      if (current.querySelector('button[aria-label*="Edit" i], button[title*="Edit" i], [class*="edit-button"], [aria-label*="编辑"]')) return 'user';
      if (current.querySelector('[class*="regenerate"], button[aria-label*="Regenerate" i], button[title*="Regenerate" i], [aria-label*="重新生成"]')) return 'assistant';
    }

    return null;
  }

  function inferRoles(messages) {
    for (let i = 0; i < messages.length; i += 1) {
      if (messages[i].role) continue;
      const prev = messages[i - 1];
      const next = messages[i + 1];
      if (prev && prev.role) {
        messages[i].role = prev.role === 'user' ? 'assistant' : 'user';
      } else if (next && next.role) {
        messages[i].role = next.role === 'assistant' ? 'user' : 'assistant';
      } else {
        messages[i].role = i % 2 === 0 ? 'user' : 'assistant';
      }
    }
  }

  function makeMessage(role, contentNode, rootNode, adapter) {
    if (!contentNode || !contentNode.isConnected) return null;
    if (isInChrome(contentNode)) return null;
    const mediaRoot = findMessageWrapper(rootNode || contentNode, adapter);
    const text = normalizeText(contentNode.innerText || contentNode.textContent || '');
    const media = hasMedia(contentNode) || hasMedia(mediaRoot);
    const uploadedFiles = role === 'user' && !text
      ? collectUploadedFiles({ role: 'user', contentNode, rootNode: mediaRoot })
      : [];
    if (!text && !media && !uploadedFiles.length) return null;
    if (isNoticeText(text) && !media && !uploadedFiles.length) return null;
    if (isJunkMessage(text)) return null;
    const fileNames = uploadedFiles.map((file) => file.name).join(', ');
    const preview = text || (fileNames ? `[files] ${fileNames}` : '[media]');
    return {
      role: role === 'user' ? 'user' : 'assistant',
      contentNode,
      rootNode: mediaRoot,
      uploadedFiles,
      preview: truncate(preview, 220),
      selected: true,
      plain: role === 'user',
      key: `${role === 'user' ? 'user' : 'assistant'}|${truncate(preview, 160)}`
    };
  }

  function scoreMessages(messages) {
    if (!messages || !messages.length) return -Infinity;
    const roles = new Set(messages.map((message) => message.role));
    const textLength = messages.reduce((sum, message) => sum + Math.min(message.preview.length, 500), 0);
    return messages.length * 20 + roles.size * 60 + Math.min(textLength, 20000) / 100;
  }

  function dedupeMessages(messages) {
    const seen = new Set();
    const out = [];
    for (const message of messages) {
      if (!message || !message.contentNode || seen.has(message.contentNode)) continue;
      seen.add(message.contentNode);
      out.push(message);
    }
    return out;
  }

  function sortMessages(messages) {
    return messages.slice().sort((a, b) => compareDocumentOrder(a.contentNode, b.contentNode));
  }

  function collectFromRoots(roots, adapter) {
    const unique = Array.from(new Set(roots)).filter((el) => el && el.isConnected && !isInChrome(el));
    const outermost = unique.filter((el) => !unique.some((other) => other !== el && other.contains(el)));
    const messages = [];
    for (const root of outermost) {
      const result = adapter.extractRoot ? adapter.extractRoot(root) : extractGenericRoot(root, adapter);
      for (const message of result) {
        if (message) messages.push(message);
      }
    }
    return dedupeMessages(messages);
  }

  function collectByMarkers(adapter) {
    const messages = [];
    for (const rule of adapter.markerRules || []) {
      for (const el of $$(rule.selector)) {
        if (!el.isConnected || isInChrome(el)) continue;
        const result = adapter.extractRoot ? adapter.extractRoot(el) : extractGenericRoot(el, adapter);
        for (const message of result) {
          if (message) {
            if (!message.role && rule.role) message.role = rule.role;
            messages.push(message);
          }
        }
      }
    }
    return dedupeMessages(messages);
  }

  function isMessageLike(el, adapter) {
    if (!el || !el.isConnected || isInChrome(el)) return false;
    const text = normalizeText(el.innerText || el.textContent || '');
    if (!text && !hasMedia(el)) return false;
    if (adapter.pickRootSelectors.some((selector) => el.matches(selector))) return true;
    if (/(^|[\s_-])(chat-round|message|chat-item|bubble|answer)([\s_-]|$)/i.test(classText(el))) return true;
    if (adapter.markerRules.some((rule) => el.matches(rule.selector) || el.querySelector(rule.selector))) return true;
    return false;
  }

  function collectBySiblingGroups(adapter) {
    let best = [];
    let bestScore = -Infinity;
    let visited = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) {
      if (visited > 4500) break;
      const parent = walker.currentNode;
      if (!parent || !parent.isConnected || isInChrome(parent)) continue;
      const children = Array.from(parent.children).filter((child) => child.isConnected && !isInChrome(child));
      if (children.length < 2 || children.length > 200) continue;
      visited += 1;
      const qualified = children.filter((child) => {
        const text = normalizeText(child.innerText || child.textContent || '');
        if (!text && !hasMedia(child)) return false;
        if (text.length < 8 && !hasMedia(child)) return false;
        return isMessageLike(child, adapter);
      });
      if (qualified.length < 2) continue;
      const messages = [];
      for (const child of qualified) {
        const result = adapter.extractRoot ? adapter.extractRoot(child) : extractGenericRoot(child, adapter);
        for (const message of result) {
          if (message) messages.push(message);
        }
      }
      const unique = dedupeMessages(messages);
      const score = scoreMessages(unique);
      if (score > bestScore) {
        best = unique;
        bestScore = score;
      }
    }
    return best;
  }

  function collectMessages(adapter) {
    const roots = [];
    for (const selector of adapter.rootSelectors || []) {
      roots.push(...$$(selector));
    }

    let best = collectFromRoots(roots, adapter);

    const markerMessages = collectByMarkers(adapter);
    if (scoreMessages(markerMessages) > scoreMessages(best)) best = markerMessages;

    const groupMessages = collectBySiblingGroups(adapter);
    if (scoreMessages(groupMessages) > scoreMessages(best)) best = groupMessages;

    best = dedupeMessages(best);
    inferRoles(best);
    return sortMessages(best);
  }

  /**
   * Collect the rendered messages without the expensive sibling scan.
   *
   * @param {object} adapter The active platform adapter.
   * @returns {object[]} The rendered messages.
   */
  function collectRenderedMessages(adapter) {
    const roots = [];
    for (const selector of adapter.rootSelectors || []) {
      roots.push(...$$(selector));
    }
    let best = collectFromRoots(roots, adapter);
    const markerMessages = collectByMarkers(adapter);
    if (scoreMessages(markerMessages) > scoreMessages(best)) best = markerMessages;
    best = dedupeMessages(best);
    inferRoles(best);
    return sortMessages(best);
  }

  function isPlausibleTitle(text) {
    const value = normalizeText(text);
    if (!value || value.length < 2 || value.length > 120) return false;
    if (/^(deepseek|qwen|千问|通义千问|tongyi|chat|new chat|新对话|新建对话|登录|log in|sign up|untitled|ai chat)$/i.test(value)) return false;
    if (/^(千问|通义千问)\s*[-–—|]/.test(value)) return false;
    if (/^qwen\s*[-–—|]/i.test(value)) return false;
    return true;
  }

  function deriveTitle(messages, adapter) {
    for (const selector of adapter.titleSelectors || []) {
      for (const el of $$(selector)) {
        if (el.closest('.ds-markdown, .qwen-markdown, .qk-markdown, .message-content, .ds-assistant-message-main-content')) continue;
        const value = normalizeText(el.innerText || el.textContent || '');
        if (isPlausibleTitle(value)) return truncate(value, 100);
      }
    }

    const firstUser = messages.find((message) => message.role === 'user');
    if (firstUser && isPlausibleTitle(firstUser.preview)) {
      return truncate(firstUser.preview, 70);
    }

    const docTitle = normalizeText(document.title)
      .replace(/\s*[-–—|]\s*(deepseek|qwen|千问|通义千问|tongyi).*$/i, '');
    if (isPlausibleTitle(docTitle)) return truncate(docTitle, 100);

    return 'AI Chat Export';
  }

  function sanitizeNode(node, baseUrl) {
    if (node && node.tagName === 'CANVAS') {
      const dataUrl = canvasDataUrl(node);
      if (dataUrl) {
        const img = document.createElement('img');
        img.setAttribute('src', dataUrl);
        const alt = node.getAttribute('aria-label') || node.getAttribute('title') || '';
        if (alt) img.setAttribute('alt', alt);
        return sanitizeNode(img, baseUrl);
      }
    }
    const originalImages = Array.from(node.querySelectorAll ? node.querySelectorAll('img') : []);
    const originalImageSources = originalImages.map((img) => imageSource(img));
    const rootImageSource = node.tagName === 'IMG' ? imageSource(node) : '';

    const clone = node.cloneNode(true);

    if (clone.tagName === 'IMG') {
      clone.__aiceSourceImage = node;
      if (rootImageSource) {
        const dataUrl = /^blob:/i.test(rootImageSource) ? loadedImageDataUrl(node) : '';
        clone.setAttribute('src', dataUrl || toAbsoluteUrl(rootImageSource, baseUrl));
      }
    } else {
      const clonedImages = Array.from(clone.querySelectorAll ? clone.querySelectorAll('img') : []);
      clonedImages.forEach((img, index) => {
        const src = originalImageSources[index];
        const original = originalImages[index];
        img.__aiceSourceImage = original;
        if (!src) return;
        const dataUrl = /^blob:/i.test(src) ? loadedImageDataUrl(original) : '';
        img.setAttribute('src', dataUrl || toAbsoluteUrl(src, baseUrl));
      });
    }

    const originalElements = [node, ...(node.querySelectorAll ? Array.from(node.querySelectorAll('*')) : [])];
    const clonedElements = [clone, ...(clone.querySelectorAll ? Array.from(clone.querySelectorAll('*')) : [])];
    for (let index = 0; index < originalElements.length; index += 1) {
      const original = originalElements[index];
      const cloned = clonedElements[index];
      if (original && cloned && original.tagName === 'VIDEO' && cloned.tagName === 'VIDEO') {
        cloned.__aiceSourceVideo = original;
      }
    }
    for (let index = 0; index < originalElements.length; index += 1) {
      const original = originalElements[index];
      const cloned = clonedElements[index];
      if (!original || !cloned || cloned.tagName !== 'CANVAS') continue;
      const dataUrl = canvasDataUrl(original);
      if (!dataUrl) continue;
      const img = document.createElement('img');
      img.setAttribute('src', dataUrl);
      const alt = original.getAttribute('aria-label') || original.getAttribute('title') || '';
      if (alt) img.setAttribute('alt', alt);
      cloned.replaceWith(img);
    }

    const checkboxInputs = Array.from(clone.querySelectorAll ? clone.querySelectorAll('input[type="checkbox"]') : []);
    for (const input of checkboxInputs) {
      const span = document.createElement('span');
      span.className = 'task-checkbox';
      span.textContent = input.checked ? '☑' : '☐';
      input.replaceWith(span);
    }

    const removeSelector = [
      'script', 'style', 'link', 'meta', 'iframe', 'object', 'embed', 'form',
      'input', 'textarea', 'select', 'button', 'noscript', 'canvas', 'template',
      '[hidden]', '[aria-hidden="true"]',
      '[data-execution-section="process"]',
      '[data-answer-feedback-toolbar]',
      '.ds-think-content',
      '[class*="think-content"]',
      '[class*="thinking-content"]',
      '[class*="thinking-and-sources"]',
      '[class*="reasoning-content"]',
      '[class*="feedback"]',
      '[class*="toolbar"]',
      '[class*="Toolbar"]',
      '[class*="code-header-actions"]',
      '[class*="code-header-wrapper"]',
      '[class*="code-collapse"]',
      '[class*="code-copy"]',
      '[class*="copy-button"]',
      '[class*="download-button"]',
      '[class*="qk-md-table-action"]',
      '[class*="qk-md-copy-icon"]',
      '[class*="qk-md-download"]',
      '[class*="regenerate"]',
      '[class*="edit-button"]',
      '[class*="dropdown"]',
      '[class*="popover"]',
      '[class*="tooltip"]',
      '[class*="skeleton"]',
      '[class*="loading"]',
      '[class*="scroll-down"]',
      '[class*="select-mode"]',
      '[class*="message-select"]',
      '[class*="share-selection"]',
      '[class*="bottom-anchor"]',
      '[class*="qs-bottom"]',
      '[class*="chat-user-message-header"]',
      '[class*="media-edit-toolbar"]'
    ].join(',');

    for (const el of Array.from(clone.querySelectorAll ? clone.querySelectorAll(removeSelector) : [])) {
      if (el.closest('.katex, mjx-container, math')) continue;
      el.remove();
    }

    for (const svg of Array.from(clone.querySelectorAll ? clone.querySelectorAll('svg') : [])) {
      if (svg.closest('.katex, mjx-container, math')) continue;
      const cls = classText(svg).toLowerCase();
      const isIcon = /icon|emoji|avatar|logo/.test(cls)
        || !!svg.closest('[class*="icon"], [class*="emoji"], [class*="avatar"], [class*="logo"]');
      if (isIcon) {
        svg.remove();
        continue;
      }
      const viewBox = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
      const viewBoxWidth = viewBox[2] || 0;
      const viewBoxHeight = viewBox[3] || 0;
      const width = Number.parseFloat(svg.getAttribute('width') || '0') || viewBoxWidth;
      const height = Number.parseFloat(svg.getAttribute('height') || '0') || viewBoxHeight;
      const isDiagram = /mermaid|chart|diagram|plot|graph|visual/.test(cls)
        || width > 80 || height > 80 || !!svg.closest('figure');
      if (!isDiagram) svg.remove();
    }

    const elements = [clone, ...(clone.querySelectorAll ? Array.from(clone.querySelectorAll('*')) : [])];
    for (const el of elements) {
      const inMath = !!el.closest('.katex, mjx-container, math');
      const inCode = !!el.closest('pre, code, [class*="code"], [class*="highlight"], [class*="token"]');
      const inSvg = !!el.closest('svg');

      if (!inMath) {
        for (const attr of Array.from(el.attributes || [])) {
          const name = attr.name.toLowerCase();
          if (name.startsWith('on')) {
            el.removeAttribute(attr.name);
          } else if ((name === 'style' && !inCode && !inSvg) || name === 'id' || name === 'contenteditable' || name === 'draggable'
            || name === 'spellcheck' || name === 'tabindex' || name === 'autofocus' || name === 'autoplay'
            || name === 'srcset' || name === 'sizes' || name === 'loading' || name === 'target'
            || name === 'rel' || name === 'download' || name.startsWith('data-') || name.startsWith('aria-')) {
            el.removeAttribute(attr.name);
          }
        }
      }

      if (el.tagName === 'A') {
        const href = el.getAttribute('href');
        if (!href || /^(javascript|vbscript):/i.test(href)) {
          el.removeAttribute('href');
        } else {
          el.setAttribute('href', toAbsoluteUrl(href, baseUrl));
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        }
      }

      if (el.tagName === 'IMG') {
        let src = '';
        if (el === clone) src = rootImageSource;
        if (!src) {
          src = el.getAttribute('src')
            || el.getAttribute('data-src') || el.getAttribute('data-original')
            || el.getAttribute('data-lazy-src') || firstSrcFromSrcset(el.getAttribute('srcset'));
        }
        if (src) {
          el.setAttribute('src', toAbsoluteUrl(src, baseUrl));
          el.setAttribute('loading', 'lazy');
        }
        el.removeAttribute('srcset');
        el.removeAttribute('sizes');
      }

      if (el.tagName === 'SOURCE') {
        const parent = el.parentElement;
        if (parent && parent.tagName === 'PICTURE') {
          el.remove();
        } else {
          const src = el.getAttribute('src');
          if (src) el.setAttribute('src', toAbsoluteUrl(src, baseUrl));
        }
      }

      if (el.tagName === 'VIDEO' || el.tagName === 'AUDIO') {
        el.setAttribute('controls', '');
        const src = el.getAttribute('src');
        if (src) el.setAttribute('src', toAbsoluteUrl(src, baseUrl));
        const poster = el.getAttribute('poster');
        if (poster) el.setAttribute('poster', toAbsoluteUrl(poster, baseUrl));
      }
    }

    const seenBackgrounds = new Set();
    for (let index = 0; index < originalElements.length; index += 1) {
      const original = originalElements[index];
      const cloned = clonedElements[index];
      if (!original || !cloned) continue;
      if (cloned !== clone && !clone.contains(cloned)) continue;
      if (/^(IMG|VIDEO|AUDIO|CANVAS|SOURCE|PICTURE)$/.test(original.tagName)) continue;
      if (!isLikelyContentMedia(original)) continue;
      const background = elementBackgroundSource(original);
      if (!background) continue;
      const absolute = toAbsoluteUrl(background, baseUrl);
      if (!absolute || seenBackgrounds.has(absolute)) continue;
      seenBackgrounds.add(absolute);
      const img = document.createElement('img');
      img.setAttribute('src', absolute);
      img.setAttribute('loading', 'lazy');
      const alt = original.getAttribute('aria-label') || original.getAttribute('title') || '';
      if (alt) img.setAttribute('alt', alt);
      cloned.insertBefore(img, cloned.firstChild);
    }

    if (clone.tagName === 'IMG') {
      const src = rootImageSource || clone.getAttribute('src') || '';
      if (src) {
        clone.setAttribute('src', toAbsoluteUrl(src, baseUrl));
        clone.setAttribute('loading', 'lazy');
      }
      clone.removeAttribute('srcset');
      clone.removeAttribute('sizes');
    }

    return clone;
  }

  function isLikelyContentMedia(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('[class*="avatar"], [class*="icon"], [class*="emoji"], [class*="logo"]')) return false;
    const cls = classText(el).toLowerCase();
    if (el.tagName === 'IMG') {
      const width = el.naturalWidth || el.width || 0;
      const height = el.naturalHeight || el.height || 0;
      if (width && height && width <= 32 && height <= 32) return false;
      if (/avatar|icon|emoji|logo/.test(cls)) return false;
    } else if (el.tagName === 'CANVAS') {
      const width = el.width || 0;
      const height = el.height || 0;
      if (width && height && width <= 32 && height <= 32) return false;
    } else {
      const width = el.offsetWidth || 0;
      const height = el.offsetHeight || 0;
      if (width && height && width <= 32 && height <= 32) return false;
      if (/avatar|icon|emoji|logo/.test(cls)) return false;
    }
    return true;
  }

  function collectAdjacentMedia(contentNode, role, adapter) {
    const media = [];
    const seen = new Set();
    const addElement = (el) => {
      if (!el || seen.has(el)) return;
      seen.add(el);
      if (!isLikelyContentMedia(el)) return;
      if (/^(IMG|VIDEO|AUDIO|CANVAS)$/.test(el.tagName)) {
        media.push({ kind: 'element', el });
        return;
      }
      if (elementBackgroundSource(el)) media.push({ kind: 'background', el });
    };
    const addWithin = (container) => {
      for (const el of Array.from(container.querySelectorAll('img, video, audio, canvas'))) addElement(el);
      const backgroundSelector = '[style*="background-image"], [class*="image"], [class*="img"]';
      for (const el of Array.from(container.querySelectorAll(backgroundSelector))) addElement(el);
    };
    let node = contentNode;
    for (let depth = 0; node && node.parentElement && depth < 3; depth += 1) {
      const parent = node.parentElement;
      const children = Array.from(parent.children);
      const index = children.indexOf(node);
      if (index < 0) break;
      const directions = role === 'user' ? [-1, 1] : [1];
      for (const step of directions) {
        for (let i = index + step; i >= 0 && i < children.length; i += step) {
          const sibling = children[i];
          if (sibling.contains(node)) break;
          if (markerRolesIn(sibling, adapter).size > 0) break;
          const isMessageRoot = (adapter.pickRootSelectors || []).some((selector) => {
            try {
              return sibling.matches(selector);
            } catch {
              return false;
            }
          });
          if (isMessageRoot) break;
          if (!hasMedia(sibling)) continue;
          addWithin(sibling);
        }
      }
      node = parent;
    }
    return media;
  }

  function appendExtraMedia(wrapper, rootNode, contentNode, baseUrl, role, adapter) {
    if (!rootNode || !rootNode.querySelectorAll) return;
    const existing = new Set(Array.from(wrapper.querySelectorAll('img, video, audio'))
      .map((el) => el.getAttribute('src'))
      .filter(Boolean));
    const seen = new Set();
    const extras = [];
    for (const el of Array.from(rootNode.querySelectorAll('img, video, audio, canvas'))) {
      if (contentNode.contains(el)) continue;
      if (!isLikelyContentMedia(el)) continue;
      const src = el.currentSrc || el.getAttribute('src') || el.getAttribute('data-src')
        || el.getAttribute('data-original') || el.getAttribute('data-lazy-src') || '';
      const absolute = src ? toAbsoluteUrl(src, baseUrl) : '';
      if (absolute && (existing.has(absolute) || seen.has(absolute))) continue;
      if (absolute) seen.add(absolute);
      extras.push({ kind: 'element', el, src });
    }
    const backgroundSelector = [
      '[style*="background-image"]', '[class*="image"]', '[class*="img"]',
      '[class*="thumb"]', '[class*="preview"]', '[class*="media"]'
    ].join(',');
    for (const el of Array.from(rootNode.querySelectorAll(backgroundSelector))) {
      if (contentNode.contains(el)) continue;
      if (!isLikelyContentMedia(el)) continue;
      const background = elementBackgroundSource(el);
      if (!background) continue;
      const absolute = toAbsoluteUrl(background, baseUrl);
      if (!absolute || existing.has(absolute) || seen.has(absolute)) continue;
      seen.add(absolute);
      extras.push({ kind: 'background', el, src: absolute });
    }
    if (!extras.length) {
      for (const adjacent of collectAdjacentMedia(contentNode, role, adapter)) {
        if (adjacent.kind === 'background') {
          const absolute = toAbsoluteUrl(elementBackgroundSource(adjacent.el), baseUrl);
          if (!absolute || existing.has(absolute) || seen.has(absolute)) continue;
          seen.add(absolute);
          extras.push({ kind: 'background', el: adjacent.el, src: absolute });
          continue;
        }
        const el = adjacent.el;
        const src = el.currentSrc || el.getAttribute('src') || el.getAttribute('data-src')
          || el.getAttribute('data-original') || el.getAttribute('data-lazy-src') || '';
        const absolute = src ? toAbsoluteUrl(src, baseUrl) : '';
        if (absolute && (existing.has(absolute) || seen.has(absolute))) continue;
        if (absolute) seen.add(absolute);
        extras.push({ kind: 'element', el, src });
      }
    }
    if (!extras.length) return;

    const gallery = document.createElement('div');
    gallery.className = 'attachment-gallery';
    for (const extra of extras) {
      if (extra.kind === 'background') {
        const img = document.createElement('img');
        img.setAttribute('src', extra.src);
        img.setAttribute('loading', 'lazy');
        const alt = extra.el.getAttribute('aria-label') || extra.el.getAttribute('title') || '';
        if (alt) img.setAttribute('alt', alt);
        gallery.appendChild(img);
        existing.add(extra.src);
        continue;
      }
      const clone = sanitizeNode(extra.el, baseUrl);
      gallery.appendChild(clone);
      const src = clone.getAttribute('src');
      if (src) existing.add(src);
    }
    if (gallery.children.length) wrapper.appendChild(gallery);
  }

  /**
   * The selector for the file cards in a chat message.
   */
  const FILE_ATTACHMENT_SELECTOR = [
    '[class*="file-card"]', '[class*="file-list"]', '[class*="fileitem"]',
    '[class*="file-item"]', '[class*="file_item"]', '[class*="attachment"]',
    '[class*="upload-file"]', '[class*="uploaded-file"]', '[data-file-id]',
    '[data-file-name]', '[data-filename]', '[data-file-url]', '[data-download-url]'
  ].join(',');

  /**
   * The file extensions that the exporter renders as text.
   */
  const TEXT_FILE_EXTENSIONS = new Set([
    'txt', 'text', 'md', 'markdown', 'csv', 'tsv', 'json', 'jsonl', 'xml', 'html', 'htm',
    'css', 'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'h', 'cpp', 'hpp',
    'cs', 'go', 'rs', 'rb', 'php', 'sh', 'bash', 'bat', 'ps1', 'yaml', 'yml', 'toml',
    'ini', 'cfg', 'conf', 'log', 'sql', 'r', 'rmd', 'ipynb', 'm', 'mm', 'tex', 'bib',
    'srt', 'vtt', 'lua', 'pl', 'pm', 'kt', 'kts', 'swift', 'dart', 'scala', 'clj',
    'ex', 'exs', 'erl', 'hrl', 'fs', 'fsx', 'vue', 'svelte', 'astro'
  ]);

  /**
   * The file extensions that the exporter already handles as images.
   */
  const IMAGE_FILE_EXTENSIONS = new Set([
    'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif', 'heic', 'heif', 'ico'
  ]);

  /**
   * The file extensions that the exporter already handles as videos.
   */
  const VIDEO_FILE_EXTENSIONS = new Set([
    'mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v', 'mpeg', 'mpg', 'ogv'
  ]);

  /**
   * The file extensions that the exporter reads as a PDF document.
   */
  const PDF_FILE_EXTENSIONS = new Set(['pdf']);

  /**
   * The file extensions that the exporter reads as an Office document.
   */
  const OFFICE_DOCUMENT_EXTENSIONS = new Set(['docx', 'pptx', 'xlsx']);

  /**
   * The file extensions that identify a file link in a chat message.
   */
  const FILE_LINK_EXTENSIONS = new Set([
    ...TEXT_FILE_EXTENSIONS, ...IMAGE_FILE_EXTENSIONS, ...VIDEO_FILE_EXTENSIONS,
    ...PDF_FILE_EXTENSIONS, ...OFFICE_DOCUMENT_EXTENSIONS,
    'doc', 'ppt', 'xls', 'zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz',
    'mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'epub', 'mobi'
  ]);

  /**
   * The media type pattern for text content.
   */
  const TEXT_MEDIA_TYPE_PATTERN =
    /^(text\/|application\/(json|xml|javascript|ecmascript|x-httpd-php|x-sh|yaml|sql|rtf))/i;

  /**
   * The web address of the PDF text extraction library.
   */
  const PDFJS_SOURCE_URL =
    'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.16.105/legacy/build/pdf.min.js';

  /**
   * The web address of the PDF text extraction worker.
   */
  const PDFJS_WORKER_URL =
    'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.16.105/legacy/build/pdf.worker.min.js';

  /**
   * The web address of the ZIP archive library.
   */
  const JSZIP_SOURCE_URL = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';

  /**
   * The list of script libraries that the exporter loads on demand.
   */
  const LIBRARY_URLS = {
    pdfjs: { source: PDFJS_SOURCE_URL, globalName: 'pdfjsLib', promise: null },
    pdfjsWorker: { source: PDFJS_WORKER_URL, globalName: 'pdfjsWorker', promise: null },
    jszip: { source: JSZIP_SOURCE_URL, globalName: 'JSZip', promise: null }
  };

  /**
   * The maximum number of parent fibers to inspect for a file card.
   */
  const MAX_FILE_FIBER_DEPTH = 6;

  /**
   * The maximum number of parent fibers to inspect while scanning a message.
   */
  const MAX_FILE_SCAN_DEPTH = 5;

  /**
   * The maximum number of parent fibers to inspect in a turn with no text.
   */
  const MAX_FILE_ONLY_DEPTH = 3;

  /**
   * The maximum number of message elements to scan for a file card.
   */
  const MAX_FILE_SCAN_ELEMENTS = 1500;

  /**
   * Return the first nonempty string from the supplied values.
   *
   * @param {...unknown} values The candidate values.
   * @returns {string} The first nonempty string, or an empty string.
   */
  function firstNonEmptyString(...values) {
    for (const value of values) {
      if (typeof value === 'string' && value.trim()) return value;
    }
    return '';
  }

  /**
   * Return the first nonempty identifier from the supplied values.
   *
   * @param {...unknown} values The candidate values.
   * @returns {string} The first nonempty identifier, or an empty string.
   */
  function firstIdentifier(...values) {
    for (const value of values) {
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    }
    return '';
  }

  /**
   * Return the first positive finite number from the supplied values.
   *
   * @param {...unknown} values The candidate values.
   * @returns {number} The first positive finite number, or zero.
   */
  function firstPositiveNumber(...values) {
    for (const value of values) {
      const number = Number(value);
      if (Number.isFinite(number) && number > 0) return number;
    }
    return 0;
  }

  /**
   * Return the lowercase extension of a file name.
   *
   * @param {string} name The file name.
   * @returns {string} The lowercase extension without the dot, or an empty string.
   */
  function fileExtensionOf(name) {
    const match = /\.([A-Za-z0-9]{1,12})$/.exec(String(name || '').trim());
    return match ? match[1].toLowerCase() : '';
  }

  /**
   * Format a byte count as a short human-readable size.
   *
   * @param {number} value The byte count.
   * @returns {string} The formatted size, or an empty string.
   */
  function formatFileSize(value) {
    const size = Number(value) || 0;
    if (!size) return '';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let amount = size;
    let unitIndex = 0;
    while (amount >= 1024 && unitIndex < units.length - 1) {
      amount /= 1024;
      unitIndex += 1;
    }
    const text = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
    return `${text} ${units[unitIndex]}`;
  }

  /**
   * Return the React fiber that is attached to a document element.
   *
   * @param {Element} element The document element.
   * @returns {object|null} The React fiber, or null when the element has none.
   */
  function reactFiberOf(element) {
    if (!element) return null;
    for (const key of Object.keys(element)) {
      if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
        return element[key] || null;
      }
    }
    return null;
  }

  /**
   * Convert a component property value into a normalized uploaded file record.
   *
   * @param {unknown} value The candidate property value.
   * @returns {object|null} The uploaded file record, or null when the value is not a file.
   */
  function fileRecordFromValue(value) {
    if (!value || typeof value !== 'object') return null;
    const file = value.file && typeof value.file === 'object' ? value.file : value;
    const name = firstNonEmptyString(
      value.fileName, value.file_name, value.filename,
      file.fileName, file.file_name, file.name, value.name
    );
    if (!name) return null;
    const hintKeys = [
      'fileName', 'file_name', 'signedPath', 'signed_path', 'fileUrl', 'file_url',
      'fileId', 'file_id', 'fileSize', 'file_size', 'isImage', 'mediaType', 'media_type',
      'fileType', 'file_type', 'mimeType', 'mime_type', 'file'
    ];
    const hasFileHint = hintKeys.some((key) => key in value || key in file);
    if (!hasFileHint) return null;
    const data = file.data && typeof file.data === 'object' ? file.data : null;
    const valueData = value.data && typeof value.data === 'object' ? value.data : null;
    const content = firstNonEmptyString(
      data && data.content, valueData && valueData.content,
      file.content, value.content, file.text, value.text,
      file.parsed_content, value.parsed_content
    );
    const url = firstNonEmptyString(
      value.signedPath, value.signed_path, file.signedPath, file.signed_path,
      value.file_url, value.fileUrl, value.download_url, value.downloadUrl,
      file.file_url, file.fileUrl, file.download_url, file.downloadUrl,
      value.url, file.url
    );
    const id = firstIdentifier(file.id, value.fileId, value.file_id, value.id);
    const size = firstPositiveNumber(
      value.fileSize, value.file_size, file.fileSize, file.file_size, file.size, value.size
    );
    const mediaType = firstNonEmptyString(
      value.mimeType, value.mime_type, file.mimeType, file.mime_type,
      value.file_type, value.fileType, file.file_type, file.fileType,
      value.type, file.type
    );
    const isImage = value.isImage === true || file.isImage === true
      || value.type === 'image' || file.type === 'image'
      || IMAGE_FILE_EXTENSIONS.has(fileExtensionOf(name));
    return { id, name, content, url, size, mediaType, isImage };
  }

  /**
   * Visit the component property values that can hold uploaded file records.
   *
   * @param {unknown} value The property value.
   * @param {object[]} records The output file record list.
   * @param {WeakSet<object>} seenValues The visited property values.
   * @param {number} depth The current recursion depth.
   * @returns {void}
   */
  function visitFileValues(value, records, seenValues, depth) {
    if (!value || typeof value !== 'object' || depth > 3) return;
    if (value.nodeType || seenValues.has(value)) return;
    seenValues.add(value);
    if (Array.isArray(value)) {
      for (const item of value.slice(0, 20)) visitFileValues(item, records, seenValues, depth + 1);
      return;
    }
    const record = fileRecordFromValue(value);
    if (record) records.push(record);
    for (const key of ['file', 'files', 'item', 'fileList', 'attachment', 'attachments']) {
      if (key in value) visitFileValues(value[key], records, seenValues, depth + 1);
    }
  }

  /**
   * Inspect the React fiber chain of an element for uploaded file records.
   *
   * @param {Element} element The document element.
   * @param {object[]} records The output file record list.
   * @param {WeakSet<object>} seenValues The visited property values.
   * @param {WeakSet<object>} visitedFibers The visited fibers.
   * @param {number} maxDepth The maximum number of parent fibers to inspect.
   * @returns {void}
   */
  function inspectFileFiber(element, records, seenValues, visitedFibers, maxDepth) {
    let fiber = reactFiberOf(element);
    for (let depth = 0; fiber && depth < maxDepth; depth += 1, fiber = fiber.return) {
      if (visitedFibers.has(fiber)) continue;
      visitedFibers.add(fiber);
      const props = fiber.memoizedProps;
      if (!props || typeof props !== 'object') continue;
      try {
        visitFileValues(props, records, seenValues, 0);
      } catch (error) {
        console.warn('[AI Chat Exporter] Could not read a file property:', error);
      }
    }
  }

  /**
   * Read the file name from a visible file card.
   *
   * @param {Element} card The file card element.
   * @returns {string} The file name, or an empty string.
   */
  function fileCardName(card) {
    const explicit = firstNonEmptyString(
      card.getAttribute('data-file-name'), card.getAttribute('data-filename')
    );
    if (explicit) return explicit;
    const nameNode = card.querySelector(
      '[class*="file-name"], [class*="filename"], [class*="file-name-text"]'
    );
    if (nameNode) {
      const textNode = nameNode.querySelector('[class*="name-text"], [class*="-text"]');
      const extensionNode = nameNode.querySelector('[class*="name-ext"], [class*="-ext"]');
      const text = textNode ? textNode.textContent || '' : '';
      const extension = extensionNode ? extensionNode.textContent || '' : '';
      const combined = `${text}${extension}`.trim();
      if (combined) return combined;
      const fallback = normalizeText(nameNode.textContent);
      if (fallback) return fallback;
    }
    const downloadLink = card.querySelector('a[download]');
    const downloadName = downloadLink && downloadLink.getAttribute('download');
    if (downloadName) return downloadName;
    const title = firstNonEmptyString(card.getAttribute('title'), card.getAttribute('aria-label'));
    return title && /\.[A-Za-z0-9]{1,12}$/.test(title) ? title : '';
  }

  /**
   * Build an uploaded file record from a visible file card when no React data exists.
   *
   * @param {Element} card The file card element.
   * @returns {object|null} The uploaded file record, or null.
   */
  function fileCardRecord(card) {
    const name = fileCardName(card);
    if (!name) return null;
    const link = card.matches('a[href]') ? card : card.querySelector('a[href]');
    const downloadLink = card.querySelector('a[download]');
    const url = firstNonEmptyString(
      card.getAttribute('data-file-url'), card.getAttribute('data-url'),
      card.getAttribute('data-download-url'),
      downloadLink && downloadLink.getAttribute('href'),
      link && link.getAttribute('href')
    );
    const sizeText = normalizeText(card.textContent);
    const sizeMatch = /(\d+(?:\.\d+)?)\s*(B|KB|MB|GB|TB)\b/i.exec(sizeText);
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const size = sizeMatch
      ? Math.round(Number(sizeMatch[1]) * Math.pow(1024, units.indexOf(sizeMatch[2].toUpperCase())))
      : 0;
    const preview = card.querySelector('pre');
    const content = preview ? String(preview.textContent || '').trim() : '';
    return {
      id: firstIdentifier(card.getAttribute('data-file-id')),
      name,
      content,
      url,
      size,
      mediaType: '',
      isImage: IMAGE_FILE_EXTENSIONS.has(fileExtensionOf(name))
    };
  }

  /**
   * Return true when an uploaded file is already exported as a preview.
   *
   * @param {object} record The uploaded file record.
   * @returns {boolean} True for an image or a video.
   */
  function isSkippedUploadedFile(record) {
    const extension = fileExtensionOf(record.name);
    return record.isImage || IMAGE_FILE_EXTENSIONS.has(extension) || VIDEO_FILE_EXTENSIONS.has(extension);
  }

  /**
   * Return the file name that a link shows or points to.
   *
   * @param {Element} anchor The link element.
   * @param {string} href The link address.
   * @returns {string} The file name, or an empty string.
   */
  function fileNameFromLink(anchor, href) {
    const explicit = firstNonEmptyString(
      anchor.getAttribute('download'),
      anchor.getAttribute('data-file-name'),
      anchor.getAttribute('data-filename')
    );
    if (explicit) return explicit;
    const linkText = normalizeText(anchor.textContent);
    const textMatch = /([^\s/]+\.([A-Za-z0-9]{1,12}))\b/.exec(linkText);
    if (textMatch && FILE_LINK_EXTENSIONS.has(textMatch[2].toLowerCase())) return textMatch[1];
    try {
      const url = new URL(href, location.href);
      const segment = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() || '');
      if (FILE_LINK_EXTENSIONS.has(fileExtensionOf(segment))) return segment;
    } catch {
      return '';
    }
    return '';
  }

  /**
   * Return true when a link points to an uploaded file.
   *
   * @param {Element} anchor The link element.
   * @param {string} href The link address.
   * @returns {boolean} True when the link is a file link.
   */
  function isLikelyFileLink(anchor, href) {
    if (!href || /^(javascript:|vbscript:|mailto:|tel:|#)/i.test(href)) return false;
    if (anchor.hasAttribute('download')) return true;
    if (/^(blob:|data:)/i.test(href)) return true;
    let url = null;
    try {
      url = new URL(href, location.href);
    } catch {
      return false;
    }
    const hasFileExtension = FILE_LINK_EXTENSIONS.has(fileExtensionOf(fileNameFromLink(anchor, href)));
    const hasFilePath = /\/(?:files?|attachments?|downloads?)\b/i.test(url.pathname);
    return hasFileExtension && (hasFilePath || url.hostname === location.hostname);
  }

  /**
   * Build an uploaded file record from a file link in the message.
   *
   * @param {Element} anchor The link element.
   * @returns {object|null} The uploaded file record, or null.
   */
  function fileLinkRecord(anchor) {
    if (!anchor || isInChrome(anchor)) return null;
    const href = anchor.getAttribute('href') || '';
    if (!isLikelyFileLink(anchor, href)) return null;
    const name = fileNameFromLink(anchor, href) || 'Uploaded file';
    return {
      id: firstIdentifier(anchor.getAttribute('data-file-id')),
      name,
      content: '',
      url: href,
      size: 0,
      mediaType: '',
      isImage: IMAGE_FILE_EXTENSIONS.has(fileExtensionOf(name))
    };
  }

  /**
   * Collect uploaded file records from file links in a message.
   *
   * @param {Element} root The message root element.
   * @returns {object[]} The uploaded file records.
   */
  function collectFileLinkRecords(root) {
    if (!root || !root.querySelectorAll) return [];
    const records = [];
    for (const anchor of Array.from(root.querySelectorAll('a[href]'))) {
      const record = fileLinkRecord(anchor);
      if (record) records.push(record);
    }
    return records;
  }

  /**
   * Merge duplicate uploaded file records and keep the most complete data.
   *
   * @param {object[]} records The uploaded file records.
   * @returns {object[]} The deduplicated records.
   */
  function dedupeUploadedFiles(records) {
    const byName = new Map();
    const output = [];
    for (const record of records) {
      const key = record.name.toLowerCase();
      const bucket = byName.get(key) || [];
      const existing = bucket.find((item) => !item.size || !record.size || item.size === record.size);
      if (!existing) {
        bucket.push(record);
        byName.set(key, bucket);
        output.push(record);
        continue;
      }
      existing.content = existing.content || record.content;
      existing.url = existing.url || record.url;
      existing.id = existing.id || record.id;
      existing.mediaType = existing.mediaType || record.mediaType;
      existing.isImage = existing.isImage || record.isImage;
      if (!existing.size) existing.size = record.size;
    }
    return output;
  }

  /**
   * Return true when a file name is visible in the message text.
   *
   * @param {string} name The file name.
   * @param {string} text The normalized message text.
   * @returns {boolean} True when the name or a long enough prefix is visible.
   */
  function isUploadedFileNameVisible(name, text) {
    const normalizedName = normalizeText(name);
    if (!normalizedName || !text) return false;
    if (text.includes(normalizedName)) return true;
    const prefix = Array.from(normalizedName).slice(0, 12).join('');
    return prefix.length >= 4 && text.includes(prefix);
  }

  /**
   * Collect the files that the user uploaded in one message.
   *
   * @param {object} message The message record.
   * @returns {object[]} The uploaded file records.
   */
  function collectUploadedFiles(message) {
    if (!message || message.role !== 'user') return [];
    const root = message.rootNode || message.contentNode;
    if (!root || !root.querySelectorAll) return [];
    const records = [];
    const extraRecords = [];
    const seenValues = new WeakSet();
    const visitedFibers = new WeakSet();
    const text = normalizeText(root.textContent || '');
    const candidates = [root, ...Array.from(root.querySelectorAll(FILE_ATTACHMENT_SELECTOR))];
    for (const candidate of candidates) {
      inspectFileFiber(candidate, records, seenValues, visitedFibers, MAX_FILE_FIBER_DEPTH);
    }
    if (!records.length) {
      const descendants = Array.from(root.querySelectorAll('*'));
      const elements = text ? [root, ...descendants] : descendants;
      const depth = text ? MAX_FILE_SCAN_DEPTH : MAX_FILE_ONLY_DEPTH;
      for (const element of elements.slice(0, MAX_FILE_SCAN_ELEMENTS)) {
        inspectFileFiber(element, extraRecords, seenValues, visitedFibers, depth);
        if (extraRecords.length >= 40) break;
      }
    }
    for (const candidate of candidates) {
      const record = fileCardRecord(candidate);
      if (record) records.push(record);
    }
    records.push(...collectFileLinkRecords(root));
    const visibleExtras = text
      ? extraRecords.filter((record) => isUploadedFileNameVisible(record.name, text))
      : extraRecords;
    return dedupeUploadedFiles([...records, ...visibleExtras])
      .filter((record) => !isSkippedUploadedFile(record));
  }

  /**
   * Return true when an element contains an uploaded file record.
   *
   * @param {Element} root The message root element.
   * @returns {boolean} True when the element contains an uploaded file.
   */
  function hasUploadedFileRecords(root) {
    if (!root || !root.querySelectorAll) return false;
    try {
      return collectUploadedFiles({ role: 'user', contentNode: root, rootNode: root }).length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Resolve the download address of an uploaded file.
   *
   * @param {object} record The uploaded file record.
   * @param {object} adapter The active platform adapter.
   * @returns {string} The resolved address, or an empty string.
   */
  function resolveUploadedFileUrl(record, adapter) {
    const value = firstNonEmptyString(record.url);
    if (value) {
      if (/^(data:|blob:)/i.test(value)) return value;
      if (adapter && adapter.id === 'deepseek' && value.startsWith('/')) {
        const prefix = value.startsWith('/api/') ? '' : '/api';
        const base = `https://files.deepseeksvc.com${prefix}${value}`;
        if (/[?&]ty=/i.test(value)) return base;
        return `${base}${value.includes('?') ? '&' : '?'}ty=r`;
      }
      return toAbsoluteUrl(value, location.href);
    }
    if (adapter && adapter.id === 'qwen' && record.id) {
      return `${location.origin}/api/v1/files/${encodeURIComponent(record.id)}/content`;
    }
    return '';
  }

  /**
   * Return true when an uploaded file can be shown as text.
   *
   * @param {object} record The uploaded file record.
   * @returns {boolean} True for a text file.
   */
  function isTextUploadedFile(record) {
    if (TEXT_FILE_EXTENSIONS.has(fileExtensionOf(record.name))) return true;
    return TEXT_MEDIA_TYPE_PATTERN.test(String(record.mediaType || ''));
  }

  /**
   * Decode the text payload of a data address.
   *
   * @param {string} dataUrl The data address.
   * @returns {string} The decoded text, or an empty string.
   */
  function decodeDataUrlText(dataUrl) {
    const match = /^data:([^,]*),([\s\S]*)$/.exec(String(dataUrl || ''));
    if (!match) return '';
    const metadata = match[1] || '';
    const payload = match[2] || '';
    try {
      if (/;base64/i.test(metadata)) {
        const binary = atob(payload.replace(/\s+/g, ''));
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index += 1) {
          bytes[index] = binary.charCodeAt(index);
        }
        return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      }
      return decodeURIComponent(payload);
    } catch {
      return '';
    }
  }

  /**
   * Return the media type of a data address.
   *
   * @param {string} dataUrl The data address.
   * @returns {string} The media type, or an empty string.
   */
  function dataUrlMediaType(dataUrl) {
    const match = /^data:([^;,]*)/i.exec(String(dataUrl || ''));
    return match ? match[1].trim() : '';
  }

  /**
   * Convert the base64 payload of a data address into bytes.
   *
   * @param {string} dataUrl The data address.
   * @returns {Uint8Array} The decoded bytes.
   */
  function dataUrlToBytes(dataUrl) {
    const match = /^data:([^,]*),([\s\S]*)$/.exec(String(dataUrl || ''));
    if (!match || !/;base64/i.test(match[1] || '')) return new Uint8Array(0);
    try {
      const binary = atob((match[2] || '').replace(/\s+/g, ''));
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      return bytes;
    } catch {
      return new Uint8Array(0);
    }
  }

  /**
   * Decode bytes as UTF-8 text.
   *
   * @param {Uint8Array} bytes The input bytes.
   * @returns {string} The decoded text, or an empty string.
   */
  function decodeUtf8(bytes) {
    if (!bytes || !bytes.length) return '';
    try {
      return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    } catch {
      return '';
    }
  }

  /**
   * Decode bytes as text when the result is mostly printable.
   *
   * @param {Uint8Array} bytes The input bytes.
   * @returns {string} The printable text, or an empty string.
   */
  function decodePrintableText(bytes) {
    const text = decodeUtf8(bytes);
    if (!text) return '';
    const characters = Array.from(text);
    let printable = 0;
    for (const character of characters) {
      const code = character.codePointAt(0);
      if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 65533)) printable += 1;
    }
    return characters.length && printable / characters.length > 0.92 ? text : '';
  }

  /**
   * Return a script library from the current global scope.
   *
   * @param {string} name The global library name.
   * @returns {object|null} The library, or null.
   */
  function globalLibrary(name) {
    try {
      if (typeof globalThis !== 'undefined' && globalThis[name]) return globalThis[name];
    } catch {
      return null;
    }
    try {
      if (typeof window !== 'undefined' && window[name]) return window[name];
    } catch {
      return null;
    }
    return null;
  }

  /**
   * Load one script library on demand.
   *
   * @param {string} key The library key.
   * @returns {Promise<object|null>} The library, or null.
   */
  async function loadScriptLibrary(key) {
    const entry = LIBRARY_URLS[key];
    if (!entry) return null;
    const existing = globalLibrary(entry.globalName);
    if (existing) return existing;
    if (!entry.promise) {
      entry.promise = (async () => {
        const dataUrl = await fetchAsDataUrl(entry.source, 30000);
        const source = decodeDataUrlText(dataUrl);
        if (!source) throw new Error('The library source is empty');
        (0, eval)(source);
        const library = globalLibrary(entry.globalName);
        if (!library) throw new Error('The library global is missing');
        return library;
      })().catch((error) => {
        console.warn('[AI Chat Exporter] Could not load a document reader:', key, error);
        entry.promise = null;
        return null;
      });
    }
    return entry.promise;
  }

  /**
   * Load the PDF text extraction library.
   *
   * @returns {Promise<object|null>} The PDF library, or null.
   */
  async function loadPdfLibrary() {
    const [library, worker] = await Promise.all([
      loadScriptLibrary('pdfjs'),
      loadScriptLibrary('pdfjsWorker')
    ]);
    if (!library) return null;
    if (worker) {
      try {
        globalThis.pdfjsWorker = worker;
        if (library.PDFWorkerUtil) library.PDFWorkerUtil.isWorkerDisabled = true;
      } catch {
        return null;
      }
    }
    if (library.GlobalWorkerOptions) library.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
    return library;
  }

  /**
   * Extract the text of a PDF document.
   *
   * @param {Uint8Array} bytes The PDF bytes.
   * @returns {Promise<string>} The extracted text, or an empty string.
   */
  async function extractPdfText(bytes) {
    if (!bytes || !bytes.length) return '';
    const library = await loadPdfLibrary();
    if (!library) return '';
    let document = null;
    try {
      const loadingTask = library.getDocument({
        data: bytes,
        isEvalSupported: false,
        useSystemFonts: true
      });
      document = await loadingTask.promise;
      const pages = [];
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent();
        const lines = [];
        let line = '';
        for (const item of content.items) {
          if (typeof item.str === 'string') {
            line += item.str;
            if (item.hasEOL) {
              lines.push(line);
              line = '';
            }
          }
        }
        if (line) lines.push(line);
        pages.push(`--- Page ${pageNumber} ---\n${lines.join('\n')}`);
        if (typeof page.cleanup === 'function') page.cleanup();
      }
      return pages.join('\n\n').trim();
    } catch (error) {
      console.warn('[AI Chat Exporter] Could not read a PDF file:', error);
      return '';
    } finally {
      if (document && typeof document.destroy === 'function') {
        try {
          await document.destroy();
        } catch {
          document = null;
        }
      }
    }
  }

  /**
   * Parse an XML document.
   *
   * @param {string} text The XML text.
   * @returns {Document|null} The XML document, or null.
   */
  function parseXmlDocument(text) {
    try {
      const document = new DOMParser().parseFromString(String(text || ''), 'application/xml');
      return document.getElementsByTagName('parsererror').length ? null : document;
    } catch {
      return null;
    }
  }

  /**
   * Return the elements with the requested local name.
   *
   * @param {Element} root The root element.
   * @param {string} localName The local element name.
   * @returns {Element[]} The matching elements.
   */
  function elementsByLocalName(root, localName) {
    return Array.from(root.getElementsByTagName('*'))
      .filter((element) => element.localName === localName);
  }

  /**
   * Extract the text of a DOCX document.
   *
   * @param {object} zip The opened ZIP archive.
   * @returns {Promise<string>} The extracted text, or an empty string.
   */
  async function extractDocxText(zip) {
    const file = zip.file('word/document.xml');
    if (!file) return '';
    const document = parseXmlDocument(await file.async('string'));
    if (!document) return '';
    const lines = [];
    for (const paragraph of elementsByLocalName(document, 'p')) {
      let line = '';
      for (const node of Array.from(paragraph.getElementsByTagName('*'))) {
        if (node.localName === 't') line += node.textContent || '';
        else if (node.localName === 'tab') line += '\t';
        else if (node.localName === 'br' || node.localName === 'cr') line += '\n';
      }
      lines.push(line);
    }
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /**
   * Extract the text of a PPTX document.
   *
   * @param {object} zip The opened ZIP archive.
   * @returns {Promise<string>} The extracted text, or an empty string.
   */
  async function extractPptxText(zip) {
    const names = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
      .sort((left, right) => Number(left.match(/\d+/)) - Number(right.match(/\d+/)));
    const sections = [];
    for (const name of names) {
      const document = parseXmlDocument(await zip.file(name).async('string'));
      if (!document) continue;
      const lines = [];
      for (const paragraph of elementsByLocalName(document, 'p')) {
        const texts = elementsByLocalName(paragraph, 't').map((node) => node.textContent || '');
        if (texts.length) lines.push(texts.join(''));
      }
      const slideNumber = Number(name.match(/\d+/));
      sections.push(`--- Slide ${slideNumber} ---\n${lines.join('\n')}`);
    }
    return sections.join('\n\n').trim();
  }

  /**
   * Extract the text of an XLSX document.
   *
   * @param {object} zip The opened ZIP archive.
   * @returns {Promise<string>} The extracted text, or an empty string.
   */
  async function extractXlsxText(zip) {
    const sharedStrings = [];
    const sharedFile = zip.file('xl/sharedStrings.xml');
    if (sharedFile) {
      const document = parseXmlDocument(await sharedFile.async('string'));
      if (document) {
        for (const item of elementsByLocalName(document, 'si')) {
          sharedStrings.push(elementsByLocalName(item, 't').map((node) => node.textContent || '').join(''));
        }
      }
    }
    const names = Object.keys(zip.files)
      .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/.test(name))
      .sort((left, right) => Number(left.match(/\d+/)) - Number(right.match(/\d+/)));
    const sections = [];
    for (const name of names) {
      const document = parseXmlDocument(await zip.file(name).async('string'));
      if (!document) continue;
      const lines = [];
      for (const row of elementsByLocalName(document, 'row')) {
        const values = [];
        for (const cell of elementsByLocalName(row, 'c')) {
          const type = cell.getAttribute('t') || '';
          if (type === 'inlineStr') {
            values.push(elementsByLocalName(cell, 't').map((node) => node.textContent || '').join(''));
            continue;
          }
          const valueNode = elementsByLocalName(cell, 'v')[0];
          const raw = valueNode ? valueNode.textContent || '' : '';
          if (type === 's') values.push(sharedStrings[Number(raw)] || '');
          else if (type === 'b') values.push(raw === '1' ? 'TRUE' : 'FALSE');
          else values.push(raw);
        }
        if (values.some(Boolean)) lines.push(values.join('\t'));
      }
      const sheetNumber = Number(name.match(/\d+/));
      sections.push(`--- Sheet ${sheetNumber} ---\n${lines.join('\n')}`);
    }
    return sections.join('\n\n').trim();
  }

  /**
   * Extract the text of an Office document.
   *
   * @param {Uint8Array} bytes The document bytes.
   * @param {string} extension The lowercase file extension.
   * @returns {Promise<string>} The extracted text, or an empty string.
   */
  async function extractOfficeText(bytes, extension) {
    if (!bytes || !bytes.length) return '';
    const library = await loadScriptLibrary('jszip');
    if (!library) return '';
    try {
      const zip = await library.loadAsync(bytes);
      if (extension === 'docx') return await extractDocxText(zip);
      if (extension === 'pptx') return await extractPptxText(zip);
      if (extension === 'xlsx') return await extractXlsxText(zip);
      return '';
    } catch (error) {
      console.warn('[AI Chat Exporter] Could not read an Office file:', error);
      return '';
    }
  }

  /**
   * Extract readable text from the bytes of one uploaded file.
   *
   * @param {object} record The uploaded file record.
   * @param {string} dataUrl The file data address.
   * @returns {Promise<string>} The extracted text, or an empty string.
   */
  async function extractUploadedFileText(record, dataUrl) {
    const extension = fileExtensionOf(record.name);
    const bytes = dataUrlToBytes(dataUrl);
    if (!bytes.length) return '';
    if (PDF_FILE_EXTENSIONS.has(extension)) {
      const text = await extractPdfText(bytes);
      if (text) return text;
      const printable = decodePrintableText(bytes);
      return printable.trimStart().startsWith('%PDF-') ? '' : printable;
    }
    if (OFFICE_DOCUMENT_EXTENSIONS.has(extension)) {
      const text = await extractOfficeText(bytes, extension);
      if (text) return text;
      const printable = decodePrintableText(bytes);
      return printable.startsWith('PK') ? '' : printable;
    }
    return decodePrintableText(bytes);
  }

  /**
   * Return an alternate download address for a DeepSeek uploaded file.
   *
   * @param {object} record The uploaded file record.
   * @param {object} adapter The active platform adapter.
   * @returns {string} The alternate address, or an empty string.
   */
  function alternateUploadedFileUrl(record, adapter) {
    const value = firstNonEmptyString(record.url);
    if (!adapter || adapter.id !== 'deepseek' || !value.startsWith('/')) return '';
    const prefix = value.startsWith('/api/') ? '' : '/api';
    const base = `https://files.deepseeksvc.com${prefix}${value}`;
    const type = /[?&]ty=([a-z])/i.exec(value);
    const alternate = type && type[1].toLowerCase() === 't' ? 'r' : 't';
    if (/[?&]ty=/i.test(value)) return base.replace(/([?&]ty=)[a-z]/i, `$1${alternate}`);
    return `${base}${value.includes('?') ? '&' : '?'}ty=${alternate}`;
  }

  /**
   * Load the text or the embedded data of one uploaded file.
   *
   * @param {object} record The uploaded file record.
   * @param {object} adapter The active platform adapter.
   * @returns {Promise<object>} The record with text, data address, and source address.
   */
  async function loadUploadedFile(record, adapter) {
    const result = {
      text: record.content || '',
      dataUrl: '',
      sourceUrl: resolveUploadedFileUrl(record, adapter)
    };
    if (result.text) return result;
    const url = result.sourceUrl;
    if (!url) return result;
    const candidates = [url, alternateUploadedFileUrl(record, adapter)].filter(Boolean);
    let dataUrl = '';
    let lastError = null;
    for (const candidate of candidates) {
      try {
        dataUrl = await fetchAsDataUrl(candidate, 20000);
        result.sourceUrl = candidate;
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (!dataUrl) {
      console.warn('[AI Chat Exporter] Could not include an uploaded file:', record.name, lastError);
      return result;
    }
    try {
      const mediaType = dataUrlMediaType(dataUrl);
      if (isTextUploadedFile(record) || TEXT_MEDIA_TYPE_PATTERN.test(mediaType)) {
        result.text = decodeDataUrlText(dataUrl);
      }
      if (!result.text) result.text = await extractUploadedFileText(record, dataUrl);
      if (!result.text) result.dataUrl = dataUrl;
    } catch (error) {
      console.warn('[AI Chat Exporter] Could not include an uploaded file:', record.name, error);
    }
    return result;
  }

  /**
   * Build the exported HTML block for one message with uploaded files.
   *
   * @param {object[]} files The loaded uploaded file records.
   * @returns {HTMLElement} The file attachment block.
   */
  function createFileAttachmentSection(files) {
    const container = document.createElement('div');
    container.className = 'file-attachments';
    for (const file of files) {
      const card = document.createElement('div');
      card.className = 'file-attachment';
      const heading = document.createElement('div');
      heading.className = 'file-attachment-name';
      heading.textContent = file.name;
      card.appendChild(heading);
      const meta = [formatFileSize(file.size), file.mediaType].filter(Boolean).join(' · ');
      if (meta) {
        const metaLine = document.createElement('div');
        metaLine.className = 'file-attachment-meta';
        metaLine.textContent = meta;
        card.appendChild(metaLine);
      }
      if (file.text) {
        const pre = document.createElement('pre');
        pre.className = 'file-attachment-content';
        pre.textContent = file.text;
        card.appendChild(pre);
      }
      if (file.sourceUrl) {
        const link = document.createElement('a');
        link.className = 'file-attachment-download';
        link.setAttribute('href', file.sourceUrl);
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener noreferrer');
        link.textContent = 'Open original file';
        card.appendChild(link);
      } else if (file.dataUrl) {
        const link = document.createElement('a');
        link.className = 'file-attachment-download';
        link.setAttribute('href', file.dataUrl);
        link.setAttribute('download', file.name);
        link.textContent = 'Download embedded file';
        card.appendChild(link);
      }
      container.appendChild(card);
    }
    return container;
  }

  /**
   * Append the uploaded file contents to the prepared user messages.
   *
   * @param {object[]} prepared The prepared message list.
   * @param {object} adapter The active platform adapter.
   * @returns {Promise<void>} A promise that resolves when the files are attached.
   */
  async function inlineFileAttachments(prepared, adapter) {
    const tasks = [];
    for (const item of prepared) {
      if (item.message.role !== 'user') continue;
      const files = dedupeUploadedFiles([
        ...(item.message.uploadedFiles || []),
        ...collectUploadedFiles(item.message)
      ]);
      for (const file of files) tasks.push({ item, file });
    }
    if (!tasks.length) return;
    const results = new Map();
    let cursor = 0;
    const deadline = Date.now() + 120000;
    const workerCount = Math.min(3, tasks.length);
    const workers = Array.from({ length: workerCount }, async () => {
      while (cursor < tasks.length && Date.now() < deadline) {
        const index = cursor;
        cursor += 1;
        const task = tasks[index];
        try {
          results.set(task, await loadUploadedFile(task.file, adapter));
        } catch (error) {
          console.warn('[AI Chat Exporter] Could not include an uploaded file:', task.file.name, error);
        }
      }
    });
    await Promise.all(workers);
    for (const item of prepared) {
      const files = tasks
        .filter((task) => task.item === item && results.has(task))
        .map((task) => ({ ...task.file, ...results.get(task) }));
      if (files.length) item.wrapper.appendChild(createFileAttachmentSection(files));
    }
  }

  function renderMessageContent(message, baseUrl, adapter) {
    const wrapper = document.createElement('div');
    wrapper.className = `message-content${message.role === 'user' ? ' plain-text' : ''}`;
    const clone = sanitizeNode(message.contentNode, baseUrl);
    wrapper.appendChild(clone);
    appendExtraMedia(wrapper, message.rootNode, message.contentNode, baseUrl, message.role, adapter);
    return wrapper;
  }

  function readBlobAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
      reader.readAsDataURL(blob);
    });
  }

  function gifColorIndex(red, green, blue) {
    return ((red >> 5) << 5) | ((green >> 5) << 2) | (blue >> 6);
  }

  function gifPalette() {
    const palette = new Uint8Array(256 * 3);
    for (let index = 0; index < 256; index += 1) {
      const red = (index >> 5) & 0x07;
      const green = (index >> 2) & 0x07;
      const blue = index & 0x03;
      palette[index * 3] = Math.round((red * 255) / 7);
      palette[index * 3 + 1] = Math.round((green * 255) / 7);
      palette[index * 3 + 2] = Math.round((blue * 255) / 3);
    }
    return palette;
  }

  function gifLzwEncode(indices, minimumCodeSize) {
    const clearCode = 1 << minimumCodeSize;
    const endCode = clearCode + 1;
    let codeSize = minimumCodeSize + 1;
    let nextCode = endCode + 1;
    let dictionary = new Map();
    const bytes = [];
    let bitBuffer = 0;
    let bitCount = 0;

    const writeCode = (code) => {
      bitBuffer |= code << bitCount;
      bitCount += codeSize;
      while (bitCount >= 8) {
        bytes.push(bitBuffer & 0xFF);
        bitBuffer >>= 8;
        bitCount -= 8;
      }
      if (nextCode > (1 << codeSize) - 1 && codeSize < 12) codeSize += 1;
    };

    writeCode(clearCode);
    let prefix = indices[0];
    for (let index = 1; index < indices.length; index += 1) {
      const suffix = indices[index];
      const key = prefix * 256 + suffix;
      if (dictionary.has(key)) {
        prefix = dictionary.get(key);
        continue;
      }
      writeCode(prefix);
      if (nextCode < 4096) {
        dictionary.set(key, nextCode);
        nextCode += 1;
      } else {
        writeCode(clearCode);
        dictionary = new Map();
        nextCode = endCode + 1;
        codeSize = minimumCodeSize + 1;
      }
      prefix = suffix;
    }
    writeCode(prefix);
    writeCode(endCode);
    if (bitCount > 0) bytes.push(bitBuffer & 0xFF);
    return bytes;
  }

  function encodeGif(frames, width, height, delayCentiseconds) {
    const palette = gifPalette();
    const bytes = [];
    const pushText = (text) => {
      for (let index = 0; index < text.length; index += 1) bytes.push(text.charCodeAt(index));
    };
    pushText('GIF89a');
    bytes.push(width & 0xFF, (width >> 8) & 0xFF, height & 0xFF, (height >> 8) & 0xFF, 0xF7, 0, 0);
    for (const value of palette) bytes.push(value);
    bytes.push(0x21, 0xFF, 0x0B);
    pushText('NETSCAPE2.0');
    bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);
    for (const indices of frames) {
      const delay = Math.max(2, Math.min(65535, Math.round(delayCentiseconds)));
      bytes.push(0x21, 0xF9, 0x04, 0x04, delay & 0xFF, (delay >> 8) & 0xFF, 0x00, 0x00);
      bytes.push(
        0x2C, 0, 0, 0, 0,
        width & 0xFF, (width >> 8) & 0xFF,
        height & 0xFF, (height >> 8) & 0xFF,
        0x00
      );
      bytes.push(0x08);
      const data = gifLzwEncode(indices, 8);
      for (let offset = 0; offset < data.length; offset += 255) {
        const chunk = data.slice(offset, offset + 255);
        bytes.push(chunk.length, ...chunk);
      }
      bytes.push(0x00);
    }
    bytes.push(0x3B);
    return new Uint8Array(bytes);
  }

  function videoSourceUrl(video) {
    if (!video) return '';
    const direct = video.currentSrc || video.getAttribute('src') || '';
    if (direct) return toAbsoluteUrl(direct, location.href);
    const source = video.querySelector ? video.querySelector('source[src]') : null;
    return source ? toAbsoluteUrl(source.getAttribute('src') || '', location.href) : '';
  }

  function loadCaptureVideo(url) {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      if (!/^(blob:|data:)/i.test(url)) video.crossOrigin = 'anonymous';
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        video.removeEventListener('loadeddata', onReady);
        video.removeEventListener('error', onError);
        clearTimeout(timer);
        if (ok) {
          resolve(video);
          return;
        }
        video.removeAttribute('src');
        try {
          video.load();
        } catch {}
        resolve(null);
      };
      const onReady = () => finish(true);
      const onError = () => finish(false);
      const timer = setTimeout(() => finish(false), 6000);
      video.addEventListener('loadeddata', onReady, { once: true });
      video.addEventListener('error', onError, { once: true });
      video.src = url;
    });
  }

  function seekVideo(video, time) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        video.removeEventListener('seeked', onSeeked);
        video.removeEventListener('error', onError);
        clearTimeout(timer);
        resolve(ok);
      };
      const onSeeked = () => finish(true);
      const onError = () => finish(false);
      const timer = setTimeout(() => finish(video.readyState >= 2), 1800);
      video.addEventListener('seeked', onSeeked);
      video.addEventListener('error', onError);
      if (Math.abs((video.currentTime || 0) - time) < 0.01) {
        finish(video.readyState >= 2);
        return;
      }
      try {
        video.currentTime = time;
      } catch {
        finish(false);
      }
    });
  }

  function readFrameIndices(source, context, width, height) {
    try {
      context.drawImage(source, 0, 0, width, height);
      const data = context.getImageData(0, 0, width, height).data;
      const indices = new Uint8Array(width * height);
      for (let index = 0, offset = 0; index < indices.length; index += 1, offset += 4) {
        indices[index] = gifColorIndex(data[offset], data[offset + 1], data[offset + 2]);
      }
      return indices;
    } catch {
      return null;
    }
  }

  async function captureVideoFrames(video) {
    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;
    if (!width || !height) return null;
    const scale = Math.min(1, 480 / width, 320 / height);
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const previewSeconds = duration > 0 ? Math.min(duration, 6) : 0;
    const frameCount = previewSeconds > 0
      ? Math.min(12, Math.max(3, Math.round(previewSeconds * 2)))
      : 1;
    const times = [];
    if (previewSeconds > 0) {
      for (let index = 0; index < frameCount; index += 1) {
        times.push((previewSeconds * (index + 0.5)) / frameCount);
      }
    } else {
      times.push(0);
    }
    const frames = [];
    let png = '';
    const capturePng = () => {
      if (png) return;
      try {
        png = canvas.toDataURL('image/png');
      } catch {}
    };
    for (const time of times) {
      if (!(await seekVideo(video, time))) continue;
      const frame = readFrameIndices(video, context, targetWidth, targetHeight);
      if (!frame) continue;
      frames.push(frame);
      capturePng();
    }
    if (!frames.length) {
      const frame = readFrameIndices(video, context, targetWidth, targetHeight);
      if (frame) {
        frames.push(frame);
        capturePng();
      }
    }
    if (!frames.length) return null;
    const naturalDelay = previewSeconds > 0 ? (previewSeconds / frames.length) * 100 : 100;
    return {
      frames,
      width: targetWidth,
      height: targetHeight,
      delay: Math.max(2, Math.min(100, Math.round(naturalDelay))),
      png
    };
  }

  function loadImageElement(url) {
    return new Promise((resolve) => {
      const image = new Image();
      if (!/^(blob:|data:)/i.test(url)) image.crossOrigin = 'anonymous';
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(ok ? image : null);
      };
      const timer = setTimeout(() => finish(false), 6000);
      image.onload = () => finish(true);
      image.onerror = () => finish(false);
      image.src = url;
    });
  }

  async function createImageGifPreview(url) {
    const image = await loadImageElement(url);
    if (!image) return '';
    const width = image.naturalWidth || image.width || 0;
    const height = image.naturalHeight || image.height || 0;
    if (!width || !height) return '';
    const scale = Math.min(1, 480 / width, 320 / height);
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return '';
    const frame = readFrameIndices(image, context, targetWidth, targetHeight);
    if (!frame) return '';
    const encoded = encodeGif([frame], targetWidth, targetHeight, 100);
    return readBlobAsDataUrl(new Blob([encoded], { type: 'image/gif' }));
  }

  async function createCurrentVideoGifPreview(video) {
    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;
    if (!width || !height || video.readyState < 2) return '';
    const scale = Math.min(1, 480 / width, 320 / height);
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return '';
    const frame = readFrameIndices(video, context, targetWidth, targetHeight);
    if (!frame) return '';
    const encoded = encodeGif([frame], targetWidth, targetHeight, 100);
    return readBlobAsDataUrl(new Blob([encoded], { type: 'image/gif' }));
  }

  function drawToPngDataUrl(source, width, height) {
    if (!width || !height) return '';
    const scale = Math.min(1, 480 / width, 320 / height);
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext('2d');
    if (!context) return '';
    try {
      context.drawImage(source, 0, 0, targetWidth, targetHeight);
      return canvas.toDataURL('image/png');
    } catch {
      return '';
    }
  }

  async function createPngPreface(sourceVideo) {
    if (!sourceVideo || sourceVideo.tagName !== 'VIDEO') return '';
    const poster = sourceVideo.getAttribute('poster') || '';
    const posterUrl = poster ? toAbsoluteUrl(poster, location.href) : '';
    if (posterUrl) {
      const image = await loadImageElement(posterUrl);
      if (image) {
        const png = drawToPngDataUrl(
          image,
          image.naturalWidth || image.width || 0,
          image.naturalHeight || image.height || 0
        );
        if (png) return png;
      }
    }
    return drawToPngDataUrl(sourceVideo, sourceVideo.videoWidth || 0, sourceVideo.videoHeight || 0);
  }

  function normalizeVideoDataUrl(dataUrl) {
    if (!dataUrl) return '';
    if (/^data:video\//i.test(dataUrl)) return dataUrl;
    return dataUrl.replace(/^data:[^;,]*(;base64,)/, 'data:video/mp4$1');
  }

  async function fetchVideoDataUrl(sourceVideo) {
    if (!sourceVideo) return '';
    const source = videoSourceUrl(sourceVideo);
    if (!source) return '';
    try {
      return normalizeVideoDataUrl(await fetchAsDataUrl(source, 30000));
    } catch (error) {
      console.warn('[AI Chat Exporter] Could not embed video:', error);
      return '';
    }
  }

  async function createVideoMedia(sourceVideo) {
    const media = { png: '', gif: '', mp4: '' };
    if (!sourceVideo || sourceVideo.tagName !== 'VIDEO') return media;
    const mp4Promise = fetchVideoDataUrl(sourceVideo);
    const source = videoSourceUrl(sourceVideo);
    if (source) {
      const capture = await loadCaptureVideo(source);
      if (capture) {
        try {
          const result = await captureVideoFrames(capture);
          if (result) {
            media.png = result.png;
            const encoded = encodeGif(result.frames, result.width, result.height, result.delay);
            media.gif = await readBlobAsDataUrl(new Blob([encoded], { type: 'image/gif' }));
          }
        } finally {
          capture.removeAttribute('src');
          try {
            capture.load();
          } catch {}
        }
      }
    }
    if (!media.gif) media.gif = await createCurrentVideoGifPreview(sourceVideo);
    if (!media.gif) {
      const poster = sourceVideo.getAttribute('poster') || '';
      const posterUrl = poster ? toAbsoluteUrl(poster, location.href) : '';
      if (posterUrl) media.gif = await createImageGifPreview(posterUrl);
    }
    if (!media.png) media.png = await createPngPreface(sourceVideo);
    media.mp4 = await mp4Promise;
    return media;
  }

  function createVideoExport(media, alt, fallbackVideo) {
    const container = document.createElement('div');
    container.className = 'video-export';
    if (media.png) {
      const preface = document.createElement('img');
      preface.className = 'video-preface';
      preface.setAttribute('src', media.png);
      preface.setAttribute('alt', alt ? `${alt} (preface)` : 'Video preface');
      container.appendChild(preface);
    }
    if (media.gif) {
      const preview = document.createElement('img');
      preview.className = 'video-preview';
      preview.setAttribute('src', media.gif);
      preview.setAttribute('alt', alt ? `${alt} (preview)` : 'Video preview');
      container.appendChild(preview);
    }
    if (media.mp4) {
      const movie = document.createElement('video');
      movie.className = 'video-original';
      movie.setAttribute('controls', '');
      movie.setAttribute('preload', 'metadata');
      if (media.png) movie.setAttribute('poster', media.png);
      const source = document.createElement('source');
      source.setAttribute('src', media.mp4);
      source.setAttribute('type', 'video/mp4');
      movie.appendChild(source);
      container.appendChild(movie);
    } else if (fallbackVideo) {
      container.appendChild(fallbackVideo);
    }
    return container;
  }

  async function inlineVideoMedia(videos) {
    const list = Array.from(new Set(videos)).filter((video) => video && video.tagName === 'VIDEO');
    if (!list.length) return;
    const results = new Map();
    let cursor = 0;
    const deadline = Date.now() + 90000;
    const workerCount = Math.min(3, list.length);
    const workers = Array.from({ length: workerCount }, async () => {
      while (cursor < list.length && Date.now() < deadline) {
        const index = cursor;
        cursor += 1;
        const video = list[index];
        try {
          results.set(video, await createVideoMedia(video.__aiceSourceVideo));
        } catch (error) {
          console.warn('[AI Chat Exporter] Could not export video media:', error);
        }
      }
    });
    await Promise.all(workers);
    for (const video of list) {
      const media = results.get(video);
      if (!media) continue;
      const alt = video.getAttribute('aria-label') || video.getAttribute('title') || '';
      video.replaceWith(createVideoExport(media, alt, video));
    }
  }

  function gmRequestAsDataUrl(url, timeoutMs) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest !== 'function') {
        reject(new Error('GM_xmlhttpRequest unavailable'));
        return;
      }
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('Image request timed out'));
      }, timeoutMs);

      GM_xmlhttpRequest({
        method: 'GET',
        url,
        responseType: 'blob',
        timeout: timeoutMs,
        onload: async (response) => {
          if (settled) return;
          try {
            if (response.status && (response.status < 200 || response.status >= 300)) {
              throw new Error(`HTTP ${response.status}`);
            }
            let blob = response.response;
            if (!(blob instanceof Blob)) {
              const contentType = /content-type:\s*([^\r\n]+)/i.exec(response.responseHeaders || '');
              blob = new Blob([blob], { type: contentType ? contentType[1].trim() : 'application/octet-stream' });
            }
            const dataUrl = await readBlobAsDataUrl(blob);
            settled = true;
            clearTimeout(timer);
            resolve(dataUrl);
          } catch (error) {
            settled = true;
            clearTimeout(timer);
            reject(error);
          }
        },
        onerror: () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(new Error('Image request failed'));
        },
        ontimeout: () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(new Error('Image request timed out'));
        }
      });
    });
  }

  async function fetchAsDataUrl(url, timeoutMs) {
    if (/^data:/i.test(url)) return url;
    if (/^blob:/i.test(url)) {
      const response = await fetch(url);
      const blob = await response.blob();
      return readBlobAsDataUrl(blob);
    }
    try {
      return await gmRequestAsDataUrl(url, timeoutMs);
    } catch {
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const response = await fetch(url, {
          credentials: 'include',
          signal: controller ? controller.signal : undefined
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        return await readBlobAsDataUrl(blob);
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
  }

  async function inlineImages(images, baseUrl, embed) {
    const list = Array.from(new Set(images)).filter((img) => img && img.tagName === 'IMG');
    for (const img of list) {
      const src = img.getAttribute('src') || '';
      if (src) img.setAttribute('src', toAbsoluteUrl(src, baseUrl));
    }
    if (!embed) return;

    const urls = Array.from(new Set(list.map((img) => img.getAttribute('src')).filter((src) => src && !/^data:/i.test(src))));
    if (!urls.length) return;

    const results = new Map();
    let cursor = 0;
    const deadline = Date.now() + 30000;
    const workerCount = Math.min(5, urls.length);
    const workers = Array.from({ length: workerCount }, async () => {
      while (cursor < urls.length && Date.now() < deadline) {
        const index = cursor;
        cursor += 1;
        const url = urls[index];
        try {
          results.set(url, await fetchAsDataUrl(url, 12000));
        } catch (error) {
          console.warn('[AI Chat Exporter] Could not embed image:', url, error);
        }
      }
    });
    await Promise.all(workers);

    for (const img of list) {
      const src = img.getAttribute('src');
      if (src && results.has(src)) {
        img.setAttribute('src', results.get(src));
      } else if (src && !/^data:/i.test(src)) {
        const dataUrl = loadedImageDataUrl(img.__aiceSourceImage);
        if (dataUrl) img.setAttribute('src', dataUrl);
      }
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
    }
  }

  async function buildExportHtml(messages, options) {
    const adapter = options.adapter;
    const baseUrl = location.href;
    const prepared = messages.map((message) => ({
      message,
      wrapper: renderMessageContent(message, baseUrl, adapter)
    }));

    const images = [];
    const videos = [];
    for (const item of prepared) {
      images.push(...Array.from(item.wrapper.querySelectorAll('img')));
      videos.push(...Array.from(item.wrapper.querySelectorAll('video')));
    }
    await inlineImages(images, baseUrl, options.embed);
    await inlineVideoMedia(videos);
    await inlineFileAttachments(prepared, adapter);

    const needsMath = prepared.some((item) => item.wrapper.querySelector('.katex, mjx-container, math'));
    const exportDate = new Date();
    const style = ['default', 'dark', 'compact'].includes(options.style) ? options.style : 'default';
    const title = options.title || 'AI Chat Export';
    const lang = document.documentElement.lang || 'en';

    const toc = prepared.map((item, index) => {
      const text = `${item.message.role === 'user' ? 'You' : 'AI'}:${truncate(item.message.preview, 52)}`;
      return `<li class="toc-item"><a href="#msg-${index + 1}">${escapeHtml(text)}</a></li>`;
    }).join('');

    const body = prepared.map((item, index) => {
      const message = item.message;
      const heading = `${message.role === 'user' ? 'You' : 'AI'}:${truncate(message.preview, 90)}`;
      const plainClass = message.role === 'user' ? ' plain-text' : '';
      return `<div class="message ${message.role}" id="msg-${index + 1}">
  <h2 class="toc-heading">${escapeHtml(heading)}</h2>
  <div class="message-body">
    <div class="message-content${plainClass}">${item.wrapper.innerHTML || '<p>[Empty message]</p>'}</div>
  </div>
</div>`;
    }).join('\n');

    const katexLink = needsMath
      ? '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">'
      : '';

    return `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
${katexLink}
<style>${EXPORT_CSS}</style>
</head>
<body class="theme-${style}">
<nav class="toc-panel">
<h2>Contents</h2>
<ul>${toc}</ul>
</nav>
<div class="header-bar">
<div class="header-content">
<div class="header-text">
<div class="header-top">
<h1>${escapeHtml(title)}</h1>
<div class="platform-badge"><span class="platform-icon" style="background:${escapeHtml(adapter.iconBg)}">${escapeHtml(adapter.iconText)}</span><span class="platform-name">${escapeHtml(adapter.name)}</span></div>
</div>
<div class="header-meta">
<span>Export Time: ${escapeHtml(formatClock(exportDate))}</span>
<span>${prepared.length} messages in total</span>
</div>
</div>
</div>
</div>
<div class="chat-container">
${body}
</div>
<div class="footer-bar">Generated by AI Chat Exporter (Tampermonkey) &middot; <a href="${escapeHtml(location.href)}" target="_blank" rel="noopener noreferrer">Source conversation</a></div>
</body>
</html>`;
  }

  function downloadHtml(html, filename) {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }

  const state = {
    adapter: null,
    host: null,
    shadow: null,
    overlay: null,
    modal: null,
    listEl: null,
    emptyEl: null,
    tableHead: null,
    countEl: null,
    selectedCountEl: null,
    exportBtn: null,
    titleInput: null,
    styleSelect: null,
    embedCheck: null,
    toastEl: null,
    pickBanner: null,
    messages: [],
    messageCache: new Map(),
    liveMessageKeys: new WeakMap(),
    cacheSequence: 0,
    cacheUrl: '',
    cacheTimer: null,
    cacheDelay: 0,
    cacheStarted: false,
    cacheObserver: null,
    sweeping: false,
    sweepId: 0,
    opening: false,
    autoTitle: 'AI Chat Export',
    titleEdited: false,
    lastUrl: '',
    pickMode: false,
    highlightEl: null,
    savedHighlight: null,
    savedCursor: '',
    savedOverflow: '',
    toastTimer: null,
    busy: false
  };

  function toast(message) {
    if (!state.toastEl) return;
    state.toastEl.textContent = message;
    state.toastEl.classList.add('show');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      state.toastEl.classList.remove('show');
      state.toastTimer = null;
    }, 3200);
  }

  function setOverlay(open) {
    if (!state.overlay) return;
    if (open) {
      state.overlay.classList.remove('hidden');
      state.savedOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
    } else {
      state.overlay.classList.add('hidden');
      document.documentElement.style.overflow = state.savedOverflow || '';
    }
  }

  function updateSummary() {
    const total = state.messages.length;
    const selected = state.messages.filter((message) => message.selected).length;
    if (state.countEl) state.countEl.textContent = `${total} message${total === 1 ? '' : 's'} in total`;
    if (state.selectedCountEl) state.selectedCountEl.textContent = `Selected ${selected} / ${total} messages`;
    if (state.exportBtn) {
      state.exportBtn.disabled = selected === 0 || state.busy;
      state.exportBtn.textContent = state.busy
        ? 'Exporting…'
        : `Export Selected (${selected} message${selected === 1 ? '' : 's'})`;
    }
  }

  function syncRow(index) {
    const message = state.messages[index];
    const row = state.listEl && state.listEl.children[index];
    if (!message || !row) return;
    row.classList.toggle('selected', !!message.selected);
    row.setAttribute('aria-selected', message.selected ? 'true' : 'false');
    const checkbox = row.querySelector('.checkbox');
    if (checkbox) checkbox.checked = !!message.selected;
  }

  function renderMessageList() {
    if (!state.listEl || !state.emptyEl) return;
    state.listEl.textContent = '';
    const fragment = document.createDocumentFragment();

    state.messages.forEach((message, index) => {
      const row = document.createElement('div');
      row.className = `msg-row${message.selected ? ' selected' : ''}`;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', message.selected ? 'true' : 'false');
      row.dataset.index = String(index);

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'checkbox';
      checkbox.checked = !!message.selected;
      checkbox.setAttribute('aria-label', `Select ${message.role === 'user' ? 'question' : 'answer'} ${index + 1}`);

      const badge = document.createElement('span');
      badge.className = `role-badge ${message.role}`;
      badge.textContent = message.role === 'user' ? 'Q' : 'A';

      const preview = document.createElement('span');
      preview.className = 'preview';
      preview.textContent = message.preview || '[media]';
      preview.title = message.preview || '';

      checkbox.addEventListener('change', () => {
        state.messages[index].selected = checkbox.checked;
        syncRow(index);
        updateSummary();
      });

      row.addEventListener('click', (event) => {
        if (event.target === checkbox) return;
        state.messages[index].selected = !state.messages[index].selected;
        syncRow(index);
        updateSummary();
      });

      row.append(checkbox, badge, preview);
      fragment.appendChild(row);
    });

    state.listEl.appendChild(fragment);
    const empty = state.messages.length === 0;
    state.emptyEl.classList.toggle('hidden', !empty);
    state.listEl.classList.toggle('hidden', empty);
    if (state.tableHead) state.tableHead.classList.toggle('hidden', empty);
    updateSummary();
  }

  /**
   * Return a stable identity for one rendered message element.
   *
   * @param {Element} root The message root element.
   * @returns {string} The stable identity, or an empty string.
   */
  function stableMessageIdentity(root) {
    const attributes = [
      'data-message-id', 'data-virtual-list-item-key', 'data-message-index',
      'data-index', 'data-seq-id', 'data-message-seq'
    ];
    let node = root;
    for (let depth = 0; node && depth < 8; depth += 1, node = node.parentElement) {
      for (const attribute of attributes) {
        const value = node.getAttribute ? node.getAttribute(attribute) : '';
        if (value) return `${attribute}:${value}`;
      }
    }
    return fiberMessageIdentity(root);
  }

  /**
   * Return a stable message identity from the React component properties.
   *
   * @param {Element} root The message root element.
   * @returns {string} The stable identity, or an empty string.
   */
  function fiberMessageIdentity(root) {
    let fiber = reactFiberOf(root);
    for (let depth = 0; fiber && depth < 6; depth += 1, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (!props || typeof props !== 'object') continue;
      const message = props.message || props.chatMessage || null;
      const id = firstIdentifier(
        message && message.id,
        message && message.message_id,
        props.messageId,
        props.message_id
      );
      if (id) return `fiber:${id}`;
    }
    return '';
  }

  /**
   * Return the numeric order of one rendered message.
   *
   * @param {Element} root The message root element.
   * @returns {number|null} The numeric order, or null.
   */
  function messageNumericOrder(root) {
    const attributes = [
      'data-virtual-list-item-key', 'data-message-index', 'data-index',
      'data-seq-id', 'data-message-seq'
    ];
    let node = root;
    for (let depth = 0; node && depth < 8; depth += 1, node = node.parentElement) {
      for (const attribute of attributes) {
        const value = node.getAttribute ? node.getAttribute(attribute) : '';
        if (value && /^-?\d+$/.test(value)) return Number(value);
      }
    }
    return null;
  }

  /**
   * Return the cache key for one rendered message.
   *
   * @param {object} message The message record.
   * @returns {string} The cache key.
   */
  function messageCacheKey(message) {
    const root = message.rootNode || message.contentNode;
    const stable = stableMessageIdentity(root);
    if (stable) return `${message.role}|${stable}`;
    let existing = '';
    try {
      existing = root ? state.liveMessageKeys.get(root) || '' : '';
    } catch {
      existing = '';
    }
    if (existing) return existing;
    const text = normalizeText(root && (root.innerText || root.textContent) || '');
    const characters = Array.from(text);
    const textKey = characters.length <= 240
      ? characters.join('')
      : `${characters.slice(0, 120).join('')}|${textSignature(text)}`;
    const key = `${message.role}|text:${textKey}`;
    try {
      if (root) state.liveMessageKeys.set(root, key);
    } catch {
      return key;
    }
    return key;
  }

  /**
   * Return the child index path from a root element to a descendant element.
   *
   * @param {Element} root The root element.
   * @param {Element} node The descendant element.
   * @returns {number[]|null} The path, or null.
   */
  function elementPathFromRoot(root, node) {
    const path = [];
    let current = node;
    while (current && current !== root) {
      const parent = current.parentNode;
      if (!parent) return null;
      path.unshift(Array.prototype.indexOf.call(parent.childNodes, current));
      current = parent;
    }
    return current === root ? path : null;
  }

  /**
   * Return the descendant element at a child index path.
   *
   * @param {Element} root The root element.
   * @param {number[]} path The path.
   * @returns {Element|null} The descendant element, or null.
   */
  function elementAtPath(root, path) {
    let node = root;
    for (const index of path || []) {
      node = node && node.childNodes ? node.childNodes[index] : null;
      if (!node) return null;
    }
    return node;
  }

  /**
   * Return a short signature for a text value.
   *
   * @param {string} text The text value.
   * @returns {string} The signature.
   */
  function textSignature(text) {
    let hash = 0;
    for (let index = 0; index < text.length; index += 1) {
      hash = (hash * 31 + text.charCodeAt(index)) | 0;
    }
    return `${text.length}:${hash}`;
  }

  /**
   * Return a change signature for one rendered message.
   *
   * @param {object} message The message record.
   * @returns {string} The signature.
   */
  function messageCacheSignature(message) {
    const root = message.rootNode || message.contentNode;
    const text = normalizeText(root && (root.innerText || root.textContent) || '');
    const mediaCount = root && root.querySelectorAll
      ? root.querySelectorAll('img, video, audio').length
      : 0;
    const fileCount = root && root.querySelectorAll
      ? root.querySelectorAll(FILE_ATTACHMENT_SELECTOR).length
      : 0;
    return `${textSignature(text)}|${mediaCount}|${fileCount}`;
  }

  /**
   * Create a detached snapshot of one rendered message.
   *
   * @param {object} message The message record.
   * @param {string} key The cache key.
   * @param {string} signature The change signature.
   * @returns {object|null} The snapshot, or null.
   */
  function createMessageSnapshot(message, key, signature) {
    const root = message.rootNode || message.contentNode;
    if (!root || !root.cloneNode) return null;
    const path = elementPathFromRoot(root, message.contentNode);
    if (!path) return null;
    const uploadedFiles = message.uploadedFiles && message.uploadedFiles.length
      ? message.uploadedFiles.map((file) => ({ ...file }))
      : (message.role === 'user' ? collectUploadedFiles(message).map((file) => ({ ...file })) : []);
    return {
      key,
      role: message.role,
      preview: message.preview,
      plain: message.plain,
      rootClone: root.cloneNode(true),
      contentPath: path,
      order: messageNumericOrder(root),
      sequence: 0,
      signature,
      uploadedFiles
    };
  }

  /**
   * Restore one message record from a detached snapshot.
   *
   * @param {object} snapshot The message snapshot.
   * @returns {object} The restored message record.
   */
  function restoreCachedMessage(snapshot) {
    const rootNode = snapshot.rootClone.cloneNode(true);
    const contentNode = elementAtPath(rootNode, snapshot.contentPath) || rootNode;
    return {
      role: snapshot.role,
      contentNode,
      rootNode,
      uploadedFiles: (snapshot.uploadedFiles || []).map((file) => ({ ...file })),
      preview: snapshot.preview,
      selected: true,
      plain: snapshot.plain,
      key: snapshot.key,
      order: snapshot.order,
      sequence: snapshot.sequence,
      cached: true
    };
  }

  /**
   * Reset the message cache when the conversation URL changes.
   *
   * @returns {void}
   */
  function ensureMessageCacheSession() {
    if (state.cacheUrl === location.href) return;
    state.cacheUrl = location.href;
    state.messageCache.clear();
    state.liveMessageKeys = new WeakMap();
    state.cacheSequence = 0;
  }

  /**
   * Store the currently rendered messages in the message cache.
   *
   * @param {object[]} liveMessages The currently rendered messages.
   * @returns {void}
   */
  function cacheMessageList(liveMessages, reorder) {
    ensureMessageCacheSession();
    for (const message of liveMessages) {
      const key = messageCacheKey(message);
      message.key = key;
      const signature = messageCacheSignature(message);
      const existing = state.messageCache.get(key);
      if (existing && existing.signature === signature) {
        const order = messageNumericOrder(message.rootNode || message.contentNode);
        if (order != null) existing.order = order;
        if (reorder && existing.sweepId !== state.sweepId) {
          existing.sequence = state.cacheSequence += 1;
          existing.sweepId = state.sweepId;
        }
        continue;
      }
      let snapshot = null;
      try {
        snapshot = createMessageSnapshot(message, key, signature);
      } catch {
        snapshot = null;
      }
      if (!snapshot) continue;
      if (reorder || !existing) {
        snapshot.sequence = state.cacheSequence += 1;
        snapshot.sweepId = state.sweepId;
      } else {
        snapshot.sequence = existing.sequence;
      }
      state.messageCache.set(key, snapshot);
    }
    while (state.messageCache.size > 2000) {
      const oldest = state.messageCache.keys().next().value;
      state.messageCache.delete(oldest);
    }
  }

  /**
   * Cache the messages that are currently rendered in the page.
   *
   * @returns {void}
   */
  function cacheRenderedMessages(reorder) {
    if (!state.adapter) return;
    if (state.sweeping && !reorder) return;
    ensureMessageCacheSession();
    let liveMessages = [];
    try {
      liveMessages = collectRenderedMessages(state.adapter);
    } catch {
      return;
    }
    cacheMessageList(liveMessages, reorder);
  }

  /**
   * Merge the live messages with the detached message cache.
   *
   * @param {object[]} liveMessages The currently rendered messages.
   * @returns {object[]} The merged messages.
   */
  function mergeLiveAndCachedMessages(liveMessages) {
    const liveKeys = new Set();
    const merged = [];
    for (const message of liveMessages) {
      const key = messageCacheKey(message);
      message.key = key;
      const snapshot = state.messageCache.get(key);
      if (snapshot) {
        const order = messageNumericOrder(message.rootNode || message.contentNode);
        message.order = order != null ? order : snapshot.order;
        message.sequence = snapshot.sequence;
        snapshot.order = message.order;
      }
      liveKeys.add(key);
      merged.push(message);
    }
    for (const [key, snapshot] of state.messageCache) {
      if (liveKeys.has(key)) continue;
      merged.push(restoreCachedMessage(snapshot));
    }
    const hasAllOrders = merged.every((message) => typeof message.order === 'number');
    if (hasAllOrders) return merged.sort((left, right) => left.order - right.order);
    return merged.sort((left, right) => (left.sequence || 0) - (right.sequence || 0));
  }

  /**
   * Return true when a DOM mutation change affects a message element.
   *
   * @param {Node} node The changed node.
   * @param {object} adapter The active platform adapter.
   * @returns {boolean} True when the node contains or matches a message.
   */
  function isMessageMutationNode(node, adapter) {
    if (!node || node.nodeType !== 1 || !adapter) return false;
    const selectors = [...(adapter.rootSelectors || []), ...(adapter.markerRules || []).map((rule) => rule.selector)];
    return selectors.some((selector) => {
      try {
        return node.matches(selector) || !!node.querySelector(selector);
      } catch {
        return false;
      }
    });
  }

  /**
   * Start the scroll and mutation watcher that fills the message cache.
   *
   * @returns {void}
   */
  function startMessageCache() {
    if (state.cacheStarted) return;
    state.cacheStarted = true;
    const schedule = (delay) => {
      if (state.cacheTimer && state.cacheDelay <= delay) return;
      if (state.cacheTimer) clearTimeout(state.cacheTimer);
      state.cacheDelay = delay;
      state.cacheTimer = setTimeout(() => {
        state.cacheTimer = null;
        state.cacheDelay = 0;
        cacheRenderedMessages();
      }, delay);
    };
    document.addEventListener('scroll', () => schedule(200), true);
    window.addEventListener('scroll', () => schedule(200), { passive: true });
    if (typeof MutationObserver === 'function') {
      state.cacheObserver = new MutationObserver((records) => {
        if (records.some((record) => {
          if (record.type !== 'childList') return false;
          return [...record.addedNodes, ...record.removedNodes]
            .some((node) => isMessageMutationNode(node, state.adapter));
        })) {
          schedule(100);
        }
      });
      state.cacheObserver.observe(document.body, { childList: true, subtree: true });
    }
    schedule(0);
  }

  /**
   * Wait for a short time.
   *
   * @param {number} milliseconds The wait time.
   * @returns {Promise<void>} A promise that resolves after the wait.
   */
  function waitForDelay(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  /**
   * Return true when an element can scroll its chat content.
   *
   * @param {Element} element The candidate element.
   * @returns {boolean} True when the element is a scroll container.
   */
  function isScrollableChatElement(element) {
    if (!element || element.nodeType !== 1) return false;
    if (element.clientHeight < 120) return false;
    if (element.scrollHeight <= element.clientHeight + 8) return false;
    try {
      const style = getComputedStyle(element);
      return /^(auto|scroll|overlay)$/i.test(style.overflowY);
    } catch {
      return false;
    }
  }

  /**
   * Find the element that scrolls the chat messages.
   *
   * @param {object} adapter The active platform adapter.
   * @returns {Element|null} The scroll container, or null.
   */
  function findChatScrollContainer(adapter) {
    let root = null;
    for (const selector of adapter.rootSelectors || []) {
      try {
        root = document.querySelector(selector);
      } catch {
        root = null;
      }
      if (root) break;
    }
    let node = root ? root.parentElement : null;
    while (node && node !== document.body && node !== document.documentElement) {
      if (isScrollableChatElement(node)) return node;
      node = node.parentElement;
    }
    const scrolling = document.scrollingElement || document.documentElement;
    return isScrollableChatElement(scrolling) ? scrolling : null;
  }

  /**
   * Wait until the scroll height of a container stops changing.
   *
   * @param {Element} container The scroll container.
   * @param {number} timeoutMs The maximum wait time.
   * @returns {Promise<void>} A promise that resolves when the height is stable.
   */
  async function waitForScrollStability(container, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    let lastHeight = container.scrollHeight;
    let stableCount = 0;
    while (Date.now() < deadline) {
      await waitForDelay(100);
      const height = container.scrollHeight;
      if (height === lastHeight) {
        stableCount += 1;
        if (stableCount >= 2) return;
      } else {
        stableCount = 0;
        lastHeight = height;
      }
    }
  }

  /**
   * Wait until the scroll height changes or the timeout ends.
   *
   * @param {Element} container The scroll container.
   * @param {number} timeoutMs The maximum wait time.
   * @returns {Promise<boolean>} True when the scroll height changed.
   */
  async function waitForHeightChange(container, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    const initialHeight = container.scrollHeight;
    while (Date.now() < deadline) {
      await waitForDelay(100);
      if (container.scrollHeight !== initialHeight) return true;
    }
    return false;
  }

  /**
   * Scroll to the top until the oldest messages stop loading.
   *
   * @param {Element} container The scroll container.
   * @param {number} deadline The time limit.
   * @returns {Promise<void>} A promise that resolves when older messages are loaded.
   */
  async function loadOlderMessages(container, deadline) {
    let stablePasses = 0;
    while (Date.now() < deadline && stablePasses < 4) {
      container.scrollTop = 1;
      await waitForDelay(80);
      container.scrollTop = 0;
      const beforeHeight = container.scrollHeight;
      const changed = await waitForHeightChange(container, 1500);
      cacheRenderedMessages(true);
      if (changed || container.scrollHeight > beforeHeight + 2) {
        stablePasses = 0;
        await waitForScrollStability(container, 1500);
        cacheRenderedMessages(true);
      } else {
        stablePasses += 1;
      }
    }
  }

  /**
   * Scroll the chat to the top and then to the bottom to cache every turn.
   *
   * @param {object} adapter The active platform adapter.
   * @returns {Promise<void>} A promise that resolves when the sweep is complete.
   */
  async function sweepChatMessages(adapter) {
    if (!adapter || state.sweeping) return;
    const container = findChatScrollContainer(adapter);
    cacheRenderedMessages();
    if (!container || container.scrollHeight <= container.clientHeight * 1.2) return;
    state.sweeping = true;
    const originalTop = container.scrollTop;
    const wasAtBottom = originalTop >= container.scrollHeight - container.clientHeight - 8;
    const deadline = Date.now() + 120000;
    toast('Caching all chat turns...');
    try {
      await loadOlderMessages(container, Math.min(deadline, Date.now() + 90000));
      await waitForDelay(400);
      cacheRenderedMessages(true);
      await waitForDelay(150);
      cacheRenderedMessages(true);
      state.sweepId += 1;
      state.cacheSequence = 0;
      for (const snapshot of state.messageCache.values()) {
        snapshot.sequence = 0;
        snapshot.sweepId = 0;
      }
      cacheRenderedMessages(true);
      let lastHeight = container.scrollHeight;
      let lastTop = -1;
      let stagnantSteps = 0;
      let stepCount = 0;
      while (Date.now() < deadline) {
        cacheRenderedMessages(true);
        const maxScroll = container.scrollHeight - container.clientHeight;
        if (container.scrollTop >= maxScroll - 8) {
          if (container.scrollHeight <= lastHeight) break;
          lastHeight = container.scrollHeight;
          await waitForDelay(200);
          continue;
        }
        const step = Math.max(160, Math.round(container.clientHeight * 0.85));
        container.scrollTop = Math.min(maxScroll, container.scrollTop + step);
        await waitForDelay(150);
        stepCount += 1;
        if (stepCount % 10 === 0) toast(`Caching chat turns... (${state.messageCache.size})`);
        if (Math.abs(container.scrollTop - lastTop) < 1) stagnantSteps += 1;
        else {
          stagnantSteps = 0;
          lastTop = container.scrollTop;
        }
        if (stagnantSteps > 8) break;
      }
      container.scrollTop = container.scrollHeight;
      await waitForDelay(250);
      cacheRenderedMessages(true);
    } finally {
      if (wasAtBottom) container.scrollTop = container.scrollHeight;
      else container.scrollTop = originalTop;
      await waitForDelay(80);
      cacheRenderedMessages(true);
      state.sweeping = false;
      toast(`Cached ${state.messageCache.size} chat turns.`);
    }
  }

  function scanAndRender() {
    const previousSelection = new Map(state.messages.map((message) => [message.key, message.selected]));
    const hadMessages = state.messages.length > 0;
    if (state.lastUrl && state.lastUrl !== location.href) {
      state.titleEdited = false;
    }
    state.lastUrl = location.href;
    const liveMessages = collectMessages(state.adapter);
    cacheMessageList(liveMessages);
    const messages = mergeLiveAndCachedMessages(liveMessages);
    if (hadMessages) {
      for (const message of messages) {
        if (previousSelection.has(message.key)) {
          message.selected = previousSelection.get(message.key);
        }
      }
    }
    state.messages = messages;
    state.autoTitle = deriveTitle(messages, state.adapter);
    if (!state.titleEdited || !state.titleInput.value.trim()) {
      state.titleInput.value = state.autoTitle;
    }
    renderMessageList();
  }

  async function openModal(fresh) {
    if (!state.overlay || state.opening) return;
    state.opening = true;
    try {
      stopPickMode();
      if (fresh) {
        try {
          await sweepChatMessages(state.adapter);
        } catch (error) {
          console.warn('[AI Chat Exporter] Could not cache all chat turns:', error);
        }
      }
      if (fresh || !state.messages.length) scanAndRender();
      setOverlay(true);
    } finally {
      state.opening = false;
    }
  }

  function closeModal() {
    setOverlay(false);
  }

  function selectAll(selected) {
    for (const message of state.messages) message.selected = selected;
    renderMessageList();
  }

  function invertSelection() {
    for (const message of state.messages) message.selected = !message.selected;
    renderMessageList();
  }

  function selectRole(role) {
    for (const message of state.messages) message.selected = message.role === role;
    renderMessageList();
  }

  async function handleExport() {
    if (state.busy) return;
    const selected = state.messages.filter((message) => message.selected);
    if (!selected.length) return;

    state.busy = true;
    updateSummary();
    try {
      const title = state.titleInput.value.trim() || state.autoTitle || 'AI Chat Export';
      const html = await buildExportHtml(selected, {
        title,
        style: state.styleSelect.value,
        embed: state.embedCheck.checked,
        adapter: state.adapter
      });
      const filename = `${sanitizeFilename(title)}_${formatFileStamp(new Date())}.html`;
      downloadHtml(html, filename);
      toast(`Exported ${selected.length} message${selected.length === 1 ? '' : 's'}.`);
      closeModal();
    } catch (error) {
      console.error('[AI Chat Exporter] Export failed:', error);
      toast(`Export failed: ${error && error.message ? error.message : error}`);
    } finally {
      state.busy = false;
      updateSummary();
    }
  }

  function clearHighlight() {
    if (!state.highlightEl) return;
    const el = state.highlightEl;
    const saved = state.savedHighlight;
    if (saved) {
      for (const [name, value] of Object.entries(saved)) {
        if (value) el.style.setProperty(name, value.value, value.priority);
        else el.style.removeProperty(name);
      }
    }
    state.highlightEl = null;
    state.savedHighlight = null;
  }

  function highlightElement(el) {
    if (!el || el === state.highlightEl) return;
    clearHighlight();
    const names = ['outline', 'outline-offset', 'background-color', 'box-shadow'];
    const saved = {};
    for (const name of names) {
      saved[name] = {
        value: el.style.getPropertyValue(name),
        priority: el.style.getPropertyPriority(name)
      };
    }
    el.style.setProperty('outline', '3px solid #10b981', 'important');
    el.style.setProperty('outline-offset', '2px', 'important');
    el.style.setProperty('background-color', 'rgba(16, 185, 129, .08)', 'important');
    el.style.setProperty('box-shadow', '0 0 0 6px rgba(16, 185, 129, .16)', 'important');
    state.highlightEl = el;
    state.savedHighlight = saved;
  }

  function findPickCandidate(start, adapter) {
    let node = start;
    while (node && node !== document.body) {
      if (adapter.pickRootSelectors.some((selector) => {
        try { return node.matches(selector); } catch { return false; }
      })) {
        return node;
      }
      node = node.parentElement;
    }
    return start;
  }

  function collectGroupFromElement(el, adapter) {
    let node = el;
    for (let depth = 0; node && node !== document.body && depth < MAX_PICK_DEPTH; depth += 1) {
      const parent = node.parentElement;
      if (!parent) break;
      const siblings = Array.from(parent.children).filter((child) => child.isConnected && isMessageLike(child, adapter));
      if (siblings.length >= 2) {
        const messages = [];
        for (const sibling of siblings) {
          const result = adapter.extractRoot ? adapter.extractRoot(sibling) : extractGenericRoot(sibling, adapter);
          for (const message of result) {
            if (message) messages.push(message);
          }
        }
        const unique = dedupeMessages(messages);
        if (unique.length >= 2) return sortMessages(unique);
      }
      node = parent;
    }
    if (adapter.id === 'qianwen') {
      const round = el.closest('.chat-round');
      if (round) {
        const messages = extractQianwenRoot(round);
        if (messages.length) return sortMessages(dedupeMessages(messages));
      }
    }
    const result = adapter.extractRoot ? adapter.extractRoot(el) : extractGenericRoot(el, adapter);
    return sortMessages(dedupeMessages(result.filter(Boolean)));
  }

  function isUiEvent(event) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    return path.includes(state.host);
  }

  function onPickMove(event) {
    if (!state.pickMode || isUiEvent(event)) return;
    const candidate = findPickCandidate(event.target, state.adapter);
    if (candidate) highlightElement(candidate);
  }

  function onPickClick(event) {
    if (!state.pickMode || isUiEvent(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const candidate = findPickCandidate(event.target, state.adapter);
    const messages = collectGroupFromElement(candidate, state.adapter);
    if (!messages.length) {
      toast('No messages detected there. Try clicking a different message bubble.');
      return;
    }
    stopPickMode();
    state.messages = messages;
    state.autoTitle = deriveTitle(messages, state.adapter);
    if (!state.titleEdited || !state.titleInput.value.trim()) state.titleInput.value = state.autoTitle;
    renderMessageList();
    setOverlay(true);
    toast(`Picked ${messages.length} message${messages.length === 1 ? '' : 's'}.`);
  }

  function onPickKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      stopPickMode();
      if (state.messages.length) setOverlay(true);
      toast('Pick mode cancelled.');
    }
  }

  function startPickMode() {
    if (!state.adapter) return;
    stopPickMode();
    setOverlay(false);
    state.pickMode = true;
    state.savedCursor = document.documentElement.style.cursor;
    document.documentElement.style.cursor = 'crosshair';
    state.pickBanner.classList.remove('hidden');
    window.addEventListener('mousemove', onPickMove, true);
    window.addEventListener('click', onPickClick, true);
    window.addEventListener('keydown', onPickKeyDown, true);
  }

  function stopPickMode() {
    if (!state.pickMode && !state.highlightEl) return;
    state.pickMode = false;
    clearHighlight();
    document.documentElement.style.cursor = state.savedCursor || '';
    if (state.pickBanner) state.pickBanner.classList.add('hidden');
    window.removeEventListener('mousemove', onPickMove, true);
    window.removeEventListener('click', onPickClick, true);
    window.removeEventListener('keydown', onPickKeyDown, true);
  }

  function handleAction(action) {
    switch (action) {
      case 'all': selectAll(true); break;
      case 'none': selectAll(false); break;
      case 'invert': invertSelection(); break;
      case 'questions': selectRole('user'); break;
      case 'answers': selectRole('assistant'); break;
      case 'refresh': scanAndRender(); break;
      case 'pick': startPickMode(); break;
      case 'cancel-pick':
        stopPickMode();
        if (state.messages.length) setOverlay(true);
        break;
      default: break;
    }
  }

  function bindUiEvents() {
    const root = state.shadow;
    root.querySelector('.fab').addEventListener('click', () => openModal(true));
    root.querySelector('.close').addEventListener('click', closeModal);
    root.querySelector('.overlay').addEventListener('click', (event) => {
      if (event.target === state.overlay) closeModal();
    });

    root.querySelector('.toolbar').addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) handleAction(button.dataset.action);
    });
    root.querySelector('.empty').addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) handleAction(button.dataset.action);
    });
    root.querySelector('.pick-banner').addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) handleAction(button.dataset.action);
    });

    state.titleInput.addEventListener('input', () => {
      state.titleEdited = true;
    });
    state.exportBtn.addEventListener('click', handleExport);

    document.addEventListener('keydown', (event) => {
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'e') {
        const target = event.target;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
        event.preventDefault();
        openModal(true);
        return;
      }
      if (event.key === 'Escape' && state.overlay && !state.overlay.classList.contains('hidden')) {
        closeModal();
      }
    });
  }

  function createUi() {
    if (document.getElementById(UI_ID)) return;
    const host = document.createElement('div');
    host.id = UI_ID;
    host.style.all = 'initial';
    document.documentElement.appendChild(host);

    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = UI_HTML;

    state.adapter = detectAdapter();
    state.host = host;
    state.shadow = shadow;
    state.overlay = shadow.querySelector('.overlay');
    state.modal = shadow.querySelector('.modal');
    state.listEl = shadow.querySelector('.msg-list');
    state.emptyEl = shadow.querySelector('.empty');
    state.tableHead = shadow.querySelector('.table-head');
    state.countEl = shadow.querySelector('.count');
    state.selectedCountEl = shadow.querySelector('.selected-count');
    state.exportBtn = shadow.querySelector('.export');
    state.titleInput = shadow.querySelector('.title-input');
    state.styleSelect = shadow.querySelector('.style');
    state.embedCheck = shadow.querySelector('.embed-check');
    state.toastEl = shadow.querySelector('.toast');
    state.pickBanner = shadow.querySelector('.pick-banner');

    bindUiEvents();
    startMessageCache();

    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('Export AI chat to HTML', () => openModal(true));
    }
  }

  function init() {
    if (document.getElementById(UI_ID)) return;
    createUi();
  }

  const ADAPTERS = {
    deepseek: {
      id: 'deepseek',
      name: 'DeepSeek',
      iconText: 'D',
      iconBg: '#4d6bfe',
      rootSelectors: ['[data-virtual-list-item-key]', '.ds-message'],
      pickRootSelectors: ['[data-virtual-list-item-key]', '.ds-message'],
      contentSelectors: ['.ds-assistant-message-main-content', '.ds-markdown', '.fbb737a4', '.ds-collapsible-text'],
      markerRules: [
        { selector: '.fbb737a4', role: 'user' },
        { selector: '.ds-assistant-message-main-content', role: 'assistant' }
      ],
      titleSelectors: [
        '[class*="chat-item"][class*="active"]',
        '[class*="chat-item"][class*="selected"]',
        '[class*="conversation-title"]',
        '[class*="chat-title"]'
      ],
      extractRoot: extractDeepSeekRoot
    },
    qwen: {
      id: 'qwen',
      name: 'Qwen',
      iconText: 'Q',
      iconBg: '#615ced',
      rootSelectors: ['.qwen-chat-message'],
      pickRootSelectors: ['.qwen-chat-message', '.chat-user-message-container', '.response-message-content'],
      contentSelectors: ['.chat-user-message', '.chat-user-message-container', '.response-message-content', '.qwen-markdown', '[class*="markdown"]'],
      markerRules: [
        { selector: '.chat-user-message', role: 'user' },
        { selector: '.response-message-content', role: 'assistant' }
      ],
      titleSelectors: [
        '[class*="conversation-title"]',
        '[class*="chat-title"]'
      ],
      extractRoot: extractQwenRoot
    },
    qianwen: {
      id: 'qianwen',
      name: 'Qianwen',
      iconText: '千',
      iconBg: '#0e9f6e',
      rootSelectors: ['.chat-question-card-wrap', '.answer-common-card', '.answerItem', '[class*="answer-card"]', '[class*="answer-item"]'],
      pickRootSelectors: ['.chat-question-card-wrap', '.chat-question-wrap', '.answer-common-card', '.answerItem', '[class*="answer-card"]', '[class*="answer-item"]'],
      contentSelectors: ['.question-text-card', '.answer-common-card', '.answerItem', '[class*="answer-card"]', '[class*="answer-item"]', '.qk-markdown', '[class*="markdown"]'],
      markerRules: [
        { selector: '.chat-question-card-wrap', role: 'user' },
        { selector: '.answer-common-card, .answerItem, [class*="answer-card"], [class*="answer-item"]', role: 'assistant' }
      ],
      titleSelectors: [
        '[class*="conversation-title"]',
        '[class*="chat-title"]'
      ],
      extractRoot: extractQianwenRoot
    },
    generic: {
      id: 'generic',
      name: 'AI Chat',
      iconText: 'AI',
      iconBg: '#374151',
      rootSelectors: ['[data-message-id]', '[data-message-role]', '[class*="message-item"]', '[class*="chat-message"]', '[class*="message-row"]'],
      pickRootSelectors: ['[data-message-id]', '[data-message-role]', '[class*="message-item"]', '[class*="chat-message"]', '[class*="message-row"]'],
      contentSelectors: ['[class*="markdown"]', '[class*="message-content"]', '[class*="prose"]', '.message-content'],
      markerRules: [
        { selector: '[data-role="user"], [class*="user-message"], [class*="question-content"]', role: 'user' },
        { selector: '[data-role="assistant"], [class*="assistant-message"], [class*="answer-content"]', role: 'assistant' }
      ],
      titleSelectors: ['header h1', 'main h1', 'h1'],
      extractRoot: null
    }
  };

  if (document.body) {
    init();
  } else {
    window.addEventListener('DOMContentLoaded', init, { once: true });
  }
})();
