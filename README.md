# aiaa5050-ai-chat-exporter

An AI chat exporter Tampermonkey user script for AIAA5050 (taught at HKUST(GZ) in the Fall 2026-2027 semester) coursework.

The script adds an **Export Chat** button to supported AI chat pages. It lists the messages that are currently rendered, lets you choose which questions and answers to include, and downloads the selection as a standalone HTML file with a table of contents, platform badge, export timestamp, and clean typography.

## Supported sites

- <https://chat.deepseek.com/a/chat/s/*>
- <https://chat.deepseek.com/share/*>
- <https://chat.qwen.ai/c/*>
- <https://www.qianwen.com/chat/*>

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Open the Tampermonkey dashboard and create a new user script.
3. Replace the template with the contents of [`ai-chat-exporter.user.js`](./ai-chat-exporter.user.js) and save it.
4. Alternatively, open the raw script URL in a browser with Tampermonkey installed and accept the installation prompt.

## Usage

1. Open a supported conversation.
2. Click **Export Chat** at the bottom right (or press `Alt+Shift+E`).
3. Select messages with the checkboxes, or use **Select All**, **Select None**, **Invert Selection**, **Select Questions**, or **Select Answers**.
4. Optionally edit the title, choose a style (`Default`, `Dark`, or `Compact`), and turn image embedding on or off.
5. Click **Export Selected**. The HTML file is saved to your downloads folder.

If the automatic detection misses a chat layout, click **Pick on page**, then click any message bubble. The script will try to collect the surrounding conversation. Press `Esc` to cancel picking.

## Notes

- The exporter captures the messages that are currently in the page DOM.
  It also caches messages while you scroll, so a virtualized conversation keeps earlier turns.
  When you open the dialog on a long conversation,
  it scrolls to the top until older turns stop loading and then sweeps down to cache every turn.
  It restores your scroll position after the sweep.
  If a reply is still streaming, wait for it to finish and press **Refresh** in the dialog.
- Image embedding uses `GM_xmlhttpRequest` (hence the broad `@connect *` permission) so images that require your session cookies can be inlined. If an image cannot be fetched, its original URL is kept.
- Each video is exported as three embedded items: a base64 PNG preface, a base64 animated GIF preview, and a base64 MP4 copy of the original video. The exporter samples the first few seconds for the GIF preview. If the browser cannot decode the frames, the video poster is used instead. If the original video cannot be fetched, its original URL is kept.
- Files that the user uploaded in the chat are exported too.
  A text file is shown as text content in its message.
  A PDF, DOCX, PPTX, or XLSX file is shown as extracted text.
  The exporter loads pdf.js and JSZip from jsDelivr when it must read such a document.
  Each exported file also shows a link to the original file.
  A file that cannot be read is embedded as a base64 download link.
  A file card with no readable address keeps its name and size.
  A file link in a user message is read in the same way.
  A turn that contains only uploaded files still appears in the selection dialog.
- The exported HTML is self-contained except for the optional KaTeX stylesheet, which is loaded from jsDelivr when mathematical formulas are present.
- Everything runs locally in the browser; no chat content is uploaded anywhere.

## License

GNU Affero General Public License v3.0. See [LICENSE](./LICENSE).
