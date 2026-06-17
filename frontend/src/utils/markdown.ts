import { marked } from "marked";
import hljs from "highlight.js";

const renderer = new marked.Renderer();

// Handle code block rendering with highlight.js and copy feature
renderer.code = function (token) {
  // Support both old and new marked signatures
  const codeText = typeof token === "object" ? token.text : arguments[0];
  const lang = typeof token === "object" ? token.lang : arguments[1];

  const language = lang || "plaintext";
  const cleanCode = codeText.replace(/\n$/, "");
  
  let highlighted = cleanCode;
  try {
    highlighted = hljs.getLanguage(language)
      ? hljs.highlight(cleanCode, { language }).value
      : hljs.highlightAuto(cleanCode).value;
  } catch (e) {
    console.error("Highlighting failed", e);
  }

  const encodedCode = encodeURIComponent(cleanCode);

  return `
    <div class="code-block-container">
      <div class="code-block-header">
        <span class="code-block-lang">${language}</span>
        <button class="copy-code-btn" data-code="${encodedCode}" type="button">
          Copy
        </button>
      </div>
      <pre><code class="hljs language-${language}">${highlighted}</code></pre>
    </div>
  `;
};

marked.setOptions({
  renderer,
  breaks: true,
  gfm: true,
});

export function parseMarkdown(content: string): string {
  try {
    return marked.parse(content) as string;
  } catch (e) {
    console.error("Markdown parsing failed", e);
    return content;
  }
}
