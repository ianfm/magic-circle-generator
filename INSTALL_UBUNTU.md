# Magic Circle Generator - Ubuntu 24 Installation Guide

This guide will walk you through the steps to install and run the Magic Circle Generator application locally on an Ubuntu 24.04 system.

## Prerequisites

The application requires Node.js and npm to run. The most reliable way to install these on Ubuntu is by using **NVM** (Node Version Manager).

### 1. Install NVM (Node Version Manager)
Open your terminal and run the following command to install NVM:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
```

After installation, reload your terminal configuration (or close and reopen your terminal):
```bash
source ~/.bashrc
```

### 2. Install Node.js
Install the latest long-term support (LTS) release of Node.js:
```bash
nvm install --lts
```

Verify that Node.js and npm are installed correctly:
```bash
node -v # Should print the version, e.g., v20.x.x
npm -v  # Should print the version, e.g., 10.x.x
```

### 3. Install Git (If not already installed)
If you haven't installed `git` yet, run the following:
```bash
sudo apt update
sudo apt install git -y
```

---

## Installation & Setup

### 1. Clone the Repository
Clone the codebase to your local machine (replace `<REPOSITORY_URL>` with your actual repository URL if you are pushing this code to GitHub, or just copy the application folder to your Ubuntu machine).

```bash
git clone <REPOSITORY_URL> magic-circle-generator
cd magic-circle-generator
```

*(Note: If you already have the source code folder on your machine, simply open a terminal and navigate (`cd`) into the `magic-circle-generator` directory.)*

### 2. Install Project Dependencies
Use npm to install all required libraries for both the frontend React app and the backend Express server:

```bash
npm install
```

---

## Running the Application

### Start the Development Servers
The application is configured to run both the Vite frontend and the Express backend concurrently with a single command. 

Run the following command:

```bash
npm run dev
```

### Accessing the App
Once the server starts up, you will see output in your terminal indicating where the servers are running:
- **Frontend App:** Generally available in your browser at [http://localhost:5173](http://localhost:5173)
- **Backend Icon Server:** Running on port `3001`

Open your web browser and navigate to `http://localhost:5173` to start using the Magic Circle Generator!

## Optional: Building for Production
If you want to build the application for a production deployment instead of development, you can create a production build by running:

```bash
npm run build
```
This will compile the frontend assets into the `dist/` directory.
