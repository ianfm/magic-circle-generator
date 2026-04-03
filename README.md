# Magic Circle Generator

A powerful, interactive web application for generating beautiful, mathematically precise magic circles, sigils, and mystical seals. Built with modern web technologies, this tool allows you to customize every aspect of your seal and export it as an SVG or high-resolution PNG.

## Features

- **Interactive Design**: Adjust symmetries, radii, line weights, and more via a sleek, sidebar UI.
- **Vast Icon Library**: Includes built-in core stylistic sigils (e.g. Diamond, Star, Leaf, Interlock) and an integrated icon browser serving over 7,400+ Material Design Icons.
- **Favorites System**: Star your favorite MDI icons directly within the browser, saving them quickly to localized storage.
- **Design History**: Keep track of your workflows with the "Saved Designs" feature! Configuration schemas are persisted entirely in local storage.
- **Local Express Backend**: Bootstraps automatically with Vite, allowing local fast-fetching of icon metadata, bypassing heavy front-end bundles.
- **High-Fidelity Exports**: Download the magic seal in purely scalable SVG or beautifully rasterized PNG forms.

## Technology Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Framer Motion, Shadcn UI
- **Backend / API**: Express, Node.js (Serves tag metadata and path data for 7400+ SVG icons)

## Getting Started

### Prerequisites

Ensure you have Node.js (v18+) and npm installed on your machine.

### Installation

1. Clone the repository and navigate into the project directory:
   ```bash
   cd magic-circle-generator
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Application Locally

The project is configured using `concurrently` to start both the backend API server (for the icon browser) and the Vite frontend simultaneously.

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```

*(Note: The icon API runs locally on port 3001, but Vite proxies requests directly to it, so you only need to access port 5173).*

### Building for Production

To build the client application and statically bundle the Vite output:
```bash
npm run build
```

The output will be placed in the `dist` folder. Note that you may need to host the `/api/` endpoints separately if deploying the icon search functionally standalone!

## Usage Guide

- **Global Settings**: Begin by choosing your overarching symmetry (e.g., 4, 5, 6, or 8 points) and general magic seal structures like line weights.
- **Core Elements**: Choose between Squares, Diamonds, Hexes, and insert custom central sigils. Use the magic icon browser to search for virtually any rune or glyph.
- **Node Elements**: Expand the circles! Add minor icons to structural points representing planetary elements or focus points. Adjust scale and style.
- **Exporting**: Use the Top-Left portion of the panel to directly "Copy PNG" to your clipboard, or explicitly download the full "SVG" vectors!
