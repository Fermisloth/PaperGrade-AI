# 📝 PaperGrade AI

### AI-powered grading for teachers who don't have time to grade 100 papers by hand.

![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=nextdotjs)
![Gemini API](https://img.shields.io/badge/Gemini_API-2.5_Flash-4285F4?style=for-the-badge&logo=google)
![Render](https://img.shields.io/badge/Deployed_on-Render-46E3B7?style=for-the-badge&logo=render)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)

---

## 🔥 Problem Statement

Teachers — especially those in under-resourced or rural schools — spend an enormous amount of their limited time manually grading handwritten essay papers one by one, leaving little room for actual teaching. A typical class of 30 students can take 4–6 hours to grade thoroughly, and with multiple classes per teacher, this compounds into a crushing administrative burden. The result: rushed feedback, inconsistent rubric application, and burnt-out educators.

---

## 💡 Solution Overview

**PaperGrade AI** lets a teacher upload a scanned handwritten essay (PDF or image), and within seconds, receives a full structured grade broken down across four rubric categories — Structure, Grammar, Argument, and Evidence — each scored out of 10. The AI (Google Gemini 2.5 Flash vision model) reads the handwriting, extracts text, and visually annotates the essay image with bounding boxes that correspond to each graded section. Teachers can process entire class sets in **Batch Mode** and export the results as a CSV in one click — turning a 5-hour grading session into under 5 minutes.

---

## 🏗️ Architecture Diagram

```mermaid
graph TD
    A[👩‍🏫 Teacher uploads PDF or Image] --> B[PdfUploader / BatchUploader\npdfjs-dist renders page 1 to canvas]
    B --> C[Convert to base64 string\n+ detect MIME type]
    C --> D[POST /api/grade\nNext.js API Route]
    D --> E{DEMO_MODE or\n?demo=true?}
    E -- Yes --> F[Return hardcoded\nSAMPLE_ESSAY_GRADING\nafter 1.5s delay]
    E -- No --> G[lib/gemini.ts\nRound-robin key selection\nGEMINI_API_KEY_1 or _2]
    G --> H[Gemini 2.5 Flash\nVision + Structured JSON\ngemini-3.6-flash model]
    H --> I{Success?}
    I -- Yes --> J[Parse GradingResponse JSON\ntextLines + rubric scores]
    I -- 429 Rate Limit --> K[Retry with alternate key\nauto-fallback to demo payload]
    J --> L[AnnotatedCanvas\nDraw bounding boxes\non HTML5 canvas]
    J --> M[FeedbackPanel\nStructure / Grammar /\nArgument / Evidence cards]
    F --> L
    K --> L
    L --> N[Hover sync between\ncanvas boxes and\nrubric cards]
    M --> N
    N --> O[📊 Batch Mode:\nBatchResultsTable\nCSV Export via Blob]
```

---

## 🔄 Sequence Diagram

```mermaid
sequenceDiagram
    participant T as 👩‍🏫 Teacher
    participant FE as Next.js Frontend
    participant API as /api/grade
    participant G as Gemini API

    T->>FE: Drops PDF or image file
    FE->>FE: Render page 1 via pdfjs-dist
    FE->>FE: Convert canvas to base64
    FE->>API: POST { pdfBase64, mimeType, demo? }

    alt DEMO_MODE=true or ?demo=true
        API->>API: Wait 1500ms (simulated latency)
        API-->>FE: Return SAMPLE_ESSAY_GRADING payload
    else Live Gemini Call
        API->>G: generateContent(gemini-3.6-flash, base64 image)
        alt Success
            G-->>API: Structured JSON { textLines, rubric }
            API-->>FE: 200 OK with GradingResponse
        else 429 Rate Limit
            API->>G: Retry with alternate GEMINI_API_KEY
            G-->>API: Structured JSON (or fallback to demo)
            API-->>FE: 200 OK (live or fallback)
        end
    end

    FE->>FE: Render AnnotatedCanvas with bounding boxes
    FE->>FE: Render FeedbackPanel with rubric scores
    T->>FE: Hover over rubric card
    FE->>FE: Highlight matching bounding box on canvas
    T->>FE: Click "Download CSV" (Batch Mode)
    FE->>T: Blob download: filename, scores, averages
```

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|---|---|---|
| **Framework** | [Next.js 14](https://nextjs.org) (App Router) | Full-stack in one repo — API routes + React frontend, SSR-ready |
| **Styling** | [Tailwind CSS](https://tailwindcss.com) | Utility-first, fast iteration, dark mode out of the box |
| **UI Components** | [shadcn/ui](https://ui.shadcn.com) | Accessible, composable components (Table, Card, Button, Progress) |
| **PDF Rendering** | [pdfjs-dist](https://mozilla.github.io/pdf.js) | Render PDF page 1 to canvas client-side with zero server dependency |
| **Canvas Annotation** | HTML5 Canvas API | Lightweight bounding-box drawing; no extra canvas library needed |
| **AI Vision Model** | [Gemini 2.5 Flash](https://deepmind.google/technologies/gemini) | Best-in-class vision + structured JSON output via `responseSchema` |
| **API Client** | `@google/genai` SDK | Official Google Gen AI SDK with structured output schema enforcement |
| **Deployment** | [Render](https://render.com) | Zero-config Web Service deploys from `render.json` Blueprint |
| **Language** | TypeScript 5 | End-to-end type safety across API response shapes and component props |

---

## ✨ Key Features

- 📄 **PDF & Image Upload** — Drag-and-drop support for `.pdf`, `.jpg`, `.png`, and `.webp` essay scans via `react-dropzone`
- 🤖 **AI Grading with Rubric Breakdown** — Gemini vision model scores each essay across 4 dimensions: Structure, Grammar, Argument, and Evidence (each out of 10)
- 🎯 **Visual Bounding-Box Annotation** — Each graded section is highlighted directly on the essay image with color-coded confidence overlays (green = high, yellow = low)
- 🔗 **Interactive Hover Sync** — Hover over a rubric card and the matching text region on the essay canvas highlights in real time
- 📦 **Batch Mode** — Upload an entire class set; the app processes papers sequentially with a live progress bar ("Grading paper 3 of 12")
- 📊 **One-Click CSV Export** — Download a spreadsheet with filename, all 4 rubric scores, and overall average for every paper
- 🎭 **Offline-Safe Demo Mode** — Append `?demo=true` to the URL to force a realistic mock grading result — perfect for pitches without a live internet dependency
- 🔑 **Dual API Key Rotation** — Automatically rotates between two Gemini API keys on 429 rate-limit errors, maximising free-tier throughput

---

## 🔍 How It Works

1. **Upload** — The teacher drops a handwritten essay scan (PDF or image) onto the upload area. If a PDF is provided, the app renders the first page into a canvas using `pdfjs-dist` and converts it to a base64-encoded PNG.

2. **Send to AI** — The base64 image is sent to the `/api/grade` Next.js API route. The route checks for demo mode and, if live, calls Google Gemini 2.5 Flash with the image and a structured grading rubric schema.

3. **AI Vision Grading** — Gemini reads the handwriting and returns a structured JSON response containing every line of text it detected (with bounding box coordinates), plus four rubric category scores with written feedback.

4. **Visual Overlay** — The frontend draws semi-transparent colored rectangles over the essay image, matching each detected text region. Green boxes indicate high-confidence reads; yellow indicates uncertain regions.

5. **Feedback Panel** — The four rubric cards (Structure, Grammar, Argument, Evidence) display the score out of 10 and detailed written feedback. Hovering a card highlights the relevant passage on the essay canvas.

6. **Batch & Export** — In Batch Mode, the teacher queues multiple files. The app grades each paper in sequence and populates a results table. One click exports the full class set as a CSV file.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A [Google AI Studio](https://aistudio.google.com/app/apikey) API key

### Installation

```bash
# Clone the repository
git clone https://github.com/Fermisloth/PaperGrade-AI.git
cd PaperGrade-AI/paper-grade-ai

# Install dependencies (legacy flag required for React 19 peer dep compatibility)
npm install --legacy-peer-deps
```

### Environment Variables

Create a `.env.local` file in the `paper-grade-ai/` directory:

```env
GEMINI_API_KEY_1="your_primary_google_ai_studio_key"
GEMINI_API_KEY_2="your_secondary_key_for_rotation"   # optional but recommended
DEMO_MODE=false
```

### Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To test demo mode without a real API key, visit: [http://localhost:3000?demo=true](http://localhost:3000?demo=true)

---

## 🔐 Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY_1` | ✅ Yes | Primary Google AI Studio API key for Gemini vision calls |
| `GEMINI_API_KEY_2` | ⚡ Recommended | Secondary key; automatically used on 429 rate-limit errors |
| `DEMO_MODE` | ❌ No | Set to `true` to always return the mock grading response (bypasses Gemini entirely) |

> **Note**: Both keys can be the same value if you only have one. The app gracefully falls back to a demo payload if both keys fail.

---

## 📁 Project Structure

```
PaperGrade-AI/
├── render.json                        # Render Blueprint (deploy config)
├── paper-grade-ai/
│   ├── .env.local                     # Local environment variables (gitignored)
│   ├── .eslintrc.json                 # ESLint config with relaxed rules for pdfjs
│   ├── tsconfig.json                  # TypeScript config (excludes reference/)
│   ├── tailwind.config.ts             # Tailwind + shadcn theme config
│   ├── components.json                # shadcn/ui registry config
│   └── src/
│       ├── app/
│       │   ├── layout.tsx             # Root layout with font and metadata
│       │   ├── page.tsx               # Main page — state machine + layout orchestration
│       │   ├── globals.css            # Global styles + CSS variables
│       │   └── api/
│       │       └── grade/
│       │           └── route.ts       # POST /api/grade — Gemini call handler
│       ├── components/
│       │   ├── pdf-uploader.tsx       # Single file drag-and-drop + PDF→canvas renderer
│       │   ├── batch-uploader.tsx     # Multi-file uploader with sequential processing
│       │   ├── annotated-canvas.tsx   # HTML5 canvas with bounding box overlays
│       │   ├── feedback-panel.tsx     # Rubric score cards with hover-sync
│       │   ├── batch-results-table.tsx# Results table + CSV export (Blob download)
│       │   ├── loading-skeleton.tsx   # Animated placeholder during grading
│       │   └── ui/                   # shadcn/ui primitives (Button, Card, Table…)
│       ├── lib/
│       │   ├── gemini.ts              # Gemini SDK wrapper — key rotation + retry logic
│       │   ├── demo-data.ts           # Hardcoded mock GradingResponse for demo mode
│       │   └── utils.ts              # Tailwind class merger utility (cn)
│       └── types/
│           └── index.ts              # Shared TypeScript interfaces (GradingResponse, Rubric…)
```

---

## ⚠️ Known Limitations

- **Bounding box accuracy on messy handwriting** — Gemini's coordinate predictions work well on legible handwriting but can drift on highly cursive or cramped essays. Coordinates are scaled 0–100 relative to page dimensions.
- **Single-page-primary grading** — The grading rubric is applied based on page 1 only; additional pages are used as supporting context but are not individually annotated.
- **Free-tier rate limits** — Google AI Studio's free tier allows ~15 requests per minute. The dual-key rotation helps, but very large batch sets may experience throttling and automatic demo fallback.
- **No persistent storage** — Grading results exist in-memory only. Refreshing the page clears all results (CSV export is the current persistence mechanism).

---

## 🗺️ Future Roadmap

- [ ] **Multi-page grading** — Full per-page annotation for long essays and exam booklets
- [ ] **Teacher accounts & history** — Save grading sessions per class, per assignment, with re-viewable results
- [ ] **LMS Integration** — Google Classroom and Canvas API connectors for bulk import of submission files and grade export
- [ ] **Plagiarism Detection** — Cross-reference batch submissions to flag suspiciously similar essays
- [ ] **Custom Rubrics** — Let teachers define their own grading categories and scoring weights
- [ ] **Handwriting Quality Score** — Flag papers that may need re-scanning due to illegibility
- [ ] **Audio Feedback** — Generate a spoken summary of the grade using Text-to-Speech for accessibility

---

## 👥 Team

| Name | Role |
|---|---|
| *(Your Name Here)* | Full Stack Developer |
| *(Team Member 2)* | AI/ML Integration |
| *(Team Member 3)* | UX Design |

> Built at **[Hackathon Name]** — *[Date]*

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2025 PaperGrade AI Team

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
```

---

<div align="center">
  <strong>PaperGrade AI</strong> — Built with ❤️ for teachers everywhere.<br/>
  <em>Grade smarter. Teach better.</em>
</div>
