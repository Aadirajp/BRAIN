# 🧠 BRAIN — Next-Gen LLM Playground & Workbench

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Groq](https://img.shields.io/badge/Groq-LPU%20Inference-F05A28?logo=groq&logoColor=white)](https://groq.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini-2.5%20%7C%202.0%20%7C%201.5-4285F4?logo=google&logoColor=white)](https://aistudio.google.com/)
[![License](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)

**BRAIN** is a client-side AI workbench designed with an **Obsidian Noir** design aesthetic. It combines ultra-fast **Groq LPU hardware inference** with **Google Gemini's 2M-token multimodal foundation models**, featuring an automated model router, real-time context window management, and zero backend overhead.

---

## ✨ Key Features

### 1. ⚡ Multi-Provider Architecture (Groq + Google Gemini)
- **Groq LPU Cluster**: Blazing-fast inference speeds (up to 800+ tok/s) across Llama 3.3 70B, Qwen, Allam, Mixtral, and Gemma models.
- **Google Gemini Foundation Models**: Native support for `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash`, and `gemini-1.5-pro`.
- **Flexible Provider Vault**: Run with **only Groq**, **only Gemini**, or **both simultaneously**. If you only provide one key, BRAIN automatically operates with that provider without errors.

### 2. 🎯 Intelligent AUTO Model Router
Never worry about manually choosing models. The dynamic **AUTO router** inspects prompt heuristics and attached media in real-time:
- 🖼️ **Images Attached** $\rightarrow$ Routes automatically to multimodal Vision models (`gemini-2.5-flash`, `llama-3.2-11b-vision-preview`).
- 🧮 **Math, Logic & Algorithmic Proofs** $\rightarrow$ Routes to deep Chain-of-Thought reasoning models (`openai/gpt-oss`, `gemini-2.5-pro`, `deepseek-r1`).
- 📚 **Heavy Codebases & Documents (1500+ chars / attachments)** $\rightarrow$ Routes to high-capacity 70B or 1M+ context models.
- 💬 **Quick Greetings & Conversational Questions** $\rightarrow$ Routes to low-latency ultra-fast models.

### 3. 🛡️ Self-Healing Inference & Error Recovery
- **Automatic Fallback on Inaccessible Models**: If an API cluster reports a 404, deprecated, or restricted model access, BRAIN automatically registers the failing model ID, re-evaluates the cluster, and switches seamlessly to the next best available model without interrupting the chat.
- **Unsupported Parameter Auto-Stripping**: Automatically isolates parameters like `reasoning_effort` so non-reasoning models never fail with HTTP 400 errors.

### 4. 📊 Context Window Visibility & Pre-Flight Sliding Window
- **Live Context Pill**: Displays real-time `{usedTokens} / {maxContext}` (e.g. `3.4k / 128k`) with an Obsidian Noir hairline gauge that dynamically transitions from terracotta to amber to crimson.
- **Detailed Token Breakdown**: Hover popover tracking System Persona, Message History, Current Draft tokens, and remaining token headroom.
- **Hardware Parameter Drawer**: Configurable Context Window Budget slider (`4k`, `8k`, `16k`, `32k`, `64k`, `Max Model Limit`).
- **FIFO Sliding Window**: Prioritizes System Persona, Pinned turns, and current user prompts while cleanly pruning older unpinned turns.

### 5. 🗜️ One-Click High-Density Context Compaction
- Summarizes multi-turn conversations into a concise, technical context memory block using Groq or Gemini.
- Preserves pinned context messages, replaces bloated history, and keeps your context clean and token-efficient.

### 6. 📁 Multimodal File & Image Processing
- **Drag & Drop / Clipboard Paste**: Drop text files, code files, or paste screenshots directly (`Cmd + V`).
- Client-side image-to-base64 formatting for instant vision analysis.

### 7. 🔒 Pure Client-Side Privacy
- **Zero Backend**: Operates 100% in your browser using pure fetch + Server-Sent Events (SSE) streaming.
- **Zero Third-Party Telemetry**: Your API keys (`gsk_...`, `AIzaSy...`) never touch any intermediate server; they are stored exclusively in your browser's `localStorage`.

---

## 🎨 Aesthetic Design Language: Obsidian Noir

- **Palette**: Deep Charcoal Canvas (`#121110`), Rich Graphite Surfaces (`#1C1917`), Hairline Warm Borders (`#38342F`), and Terracotta & Sage accents.
- **Typography**: Editorial serif typography with `Instrument Serif` / `Fraunces` combined with `JetBrains Mono` for telemetry and token metrics.
- **Interface**: Natural conversational message bubbles with collapsible reasoning traces and copy/download controls.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ installed on your machine
- A free [Groq API Key](https://console.groq.com/keys) OR a free [Google Gemini API Key](https://aistudio.google.com/app/apikey) (or both!)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Aadirajp/BRAIN.git
   cd BRAIN
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the local development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   Navigate to [http://localhost:3000](http://localhost:3000).

5. **Connect your API Key:**
   - Click the **Key icon** (`KeyRound`) in the top-right header to open the **Multi-Provider API Vault**.
   - Paste your **Groq API Key** and/or **Google Gemini API Key**.
   - Click **Save & Test Key** — models will synchronize immediately!

---

## 🛠️ Project Structure

```
BRAIN/
├── public/
│   └── brain-logo.png             # Logo assets
├── src/
│   ├── components/
│   │   ├── HeaderBar.jsx          # Top bar with model picker & provider badges
│   │   ├── GeminiWorkspace.jsx    # Conversational chat stage & file upload bar
│   │   ├── SidebarDrawer.jsx      # Vault, System Persona & Hardware Parameters
│   │   └── PromptAnalyzerCard.jsx # Paradigm heuristic detection
│   ├── utils/
│   │   ├── groqClient.js          # REST SSE client for Groq LPU models
│   │   ├── geminiClient.js        # REST SSE client for Google Gemini
│   │   ├── modelRouter.js         # Intelligent AUTO model router
│   │   ├── contextManager.js      # Token estimator, budgeter & sliding window
│   │   ├── fileHandler.js         # File & image parsing and base64 encoding
│   │   └── promptAnalyzer.js      # Zero-Shot / Few-Shot pattern classifier
│   ├── App.jsx                    # Root state & error recovery orchestrator
│   ├── main.jsx                   # React entry point with crash-guard Error Boundary
│   └── index.css                  # Obsidian Noir Tailwind typography & animations
├── index.html                     # HTML5 template
├── tailwind.config.js             # Theme & color tokens
├── vite.config.js                 # Vite bundler configuration
└── package.json                   # Dependencies & scripts
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Enter` | Send message and run inference |
| `Shift + Enter` | Insert newline in prompt textarea |
| `Cmd + V` / `Ctrl + V` | Paste image or screenshot from clipboard |

---

## 📜 License

This project is licensed under the [MIT License](LICENSE).

---

## 👤 Author

Developed with care by **[Aadirajp](https://github.com/Aadirajp)**.
Contributions and feedback are always welcome!
