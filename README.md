# How Roller Coasters Escalated Across Decades (CS475 Final Project)

An interactive D3.js v7 visualization examining how global roller coaster top speeds, maximum heights, and inversion counts have escalated across decades, highlighting the era with the largest peak jump.

## Live Demo
- Hosted at: `[<paste your GitHub Pages URL here>](https://lexion123.github.io/CS475-FinalProject/)`

## Project Structure
- `index.html` — Page layout, interactive metric toggles, and track-type filter controls
- `style.css` — Typography, button states, and tooltip styling
- `main.js` — Data parsing, decade aggregation, D3 scatter/line and peak-delta bar charts, and hover interactions
- `roller coaster dataset/rollercoaster_clean.csv` — Cleaned roller coaster dataset

## Running Locally
Because browsers block `d3.csv()` requests over `file://`, serve the folder with a local HTTP server:

1. Open a terminal in the project root folder.
2. Start a local server:
   - **Python 3:** `python -m http.server 8000`
   - **VS Code:** Right-click `index.html` and select **Open with Live Server**
3. Open `http://localhost:8000` in your browser.
