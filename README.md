# SEO & Ad Suggestions Tool (Gemini)

Simple fullstack tool where the UI asks for a URL and offers two actions:

- Get **SEO suggestions** for the page
- Generate **ad copy ideas** (titles, texts, etc.)

Both options:

- Fetch and scan the target webpage **locally on the backend**
- Send only the **extracted text content + metadata** to the **Gemini API**

## Tech stack

- **Backend**: Node.js, Express, Axios, Cheerio, `@google/generative-ai`
- **Frontend**: Static HTML/CSS/JS served by Express

## Setup

1. **Install dependencies**

   ```bash
   cd c:\Users\rafae\VibeSales2
   npm install
   ```

2. **Configure Gemini API key**

   - Copy `.env.example` to `.env`
   - Put your Gemini key in `GEMINI_API_KEY` (or `GOOGLE_API_KEY`)

   ```bash
   cp .env.example .env
   # then edit .env and set GEMINI_API_KEY
   ```

3. **Run the server**

   ```bash
   npm run start
   # or during development
   npm run dev
   ```

4. **Open the app**

   - Go to `http://localhost:3000` in your browser
   - Enter any **public** URL (must be reachable from your machine)
   - Click:
     - **Get SEO suggestions** to analyze SEO
     - **Generate ad ideas** to get ad titles/texts based on the page

## How it works

- The backend:
  - Uses **Axios** to download the target page HTML
  - Uses **Cheerio** to extract:
    - `<title>`
    - `<meta name="description">`
    - Headings (`h1`, `h2`, `h3`)
    - A truncated body text snippet
  - Builds a prompt with those fields and calls **Gemini** with `@google/generative-ai`
- The frontend:
  - Provides a URL input and two buttons
  - Calls:
    - `POST /api/seo-suggestions` for SEO
    - `POST /api/ad-suggestions` for ad ideas
  - Renders the returned suggestions in a console-style panel

