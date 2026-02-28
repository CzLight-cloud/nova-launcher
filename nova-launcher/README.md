# Nova Launcher

A modern, production-grade Minecraft launcher built with **Electron + React + Node.js**.

![Nova Launcher](https://via.placeholder.com/1280x800/08080e/5865f2?text=Nova+Launcher)

## Features

- 🔐 **Microsoft OAuth Authentication** — Full Xbox Live / Minecraft authentication flow
- 📦 **Version Management** — Download any Minecraft version via Mojang's API
- 🔧 **Mod Loader Support** — Vanilla, Forge, and Fabric
- 📊 **Download Progress** — Real-time progress bars for downloads
- 💾 **Persistent Settings** — All settings saved locally
- 🚀 **Smart Launch** — Correct JVM arguments built automatically
- 🖥️ **Custom RAM** — Per-profile RAM allocation sliders
- 🪵 **Live Logs** — Realtime game stdout/stderr console
- 💅 **Modern Dark UI** — Feather/Discord-inspired dark interface
- 📂 **Installations** — Save and manage multiple game configurations

## Getting Started

### Prerequisites

- **Node.js** 18+ 
- **npm** 9+
- **Java 17+** (for modern Minecraft versions), **Java 8** (for 1.8.x–1.12.x)
- A Microsoft account with **Minecraft: Java Edition** purchased

### Installation

```bash
# Clone the repo
git clone https://github.com/yourname/nova-launcher
cd nova-launcher

# Install dependencies
npm install

# Start in development mode
npm start
```

### Build for Production

```bash
# Build for your current platform
npm run dist

# Output is in /dist
```

## Project Structure

```
nova-launcher/
├── public/
│   └── index.html             # HTML entry point
├── src/
│   ├── main/
│   │   ├── main.js            # Electron main process
│   │   ├── preload.js         # IPC bridge / context isolation
│   │   ├── auth-manager.js    # Microsoft OAuth + Xbox Live auth
│   │   ├── minecraft-manager.js # Download + launch logic
│   │   └── settings-manager.js  # Persistent settings store
│   └── renderer/
│       ├── App.js             # Root React component
│       ├── index.js           # React entry
│       ├── components/
│       │   ├── TitleBar.js    # Custom window title bar
│       │   ├── Sidebar.js     # Navigation sidebar
│       │   └── LogsWindow.js  # Game output console
│       ├── pages/
│       │   ├── LoginPage.js   # Microsoft login screen
│       │   ├── HomePage.js    # Main launcher interface
│       │   ├── InstallationsPage.js # Manage installations
│       │   └── SettingsPage.js      # User preferences
│       ├── hooks/
│       │   ├── useAuth.js     # Authentication state
│       │   ├── useGameState.js # Game running + logs
│       │   └── useSettings.js # Settings state
│       └── styles/
│           └── globals.css    # Global design system
├── assets/
│   └── icon.png               # App icon
└── package.json
```

## Authentication Flow

1. User clicks **Sign in with Microsoft**
2. A browser window opens with Microsoft's OAuth page
3. After login, the launcher exchanges the code for tokens
4. Xbox Live → XSTS → Minecraft authentication happens automatically
5. The Minecraft profile is fetched and saved locally
6. Tokens are refreshed automatically on next launch

## Configuration

Settings are stored in:
- **Windows:** `%APPDATA%\nova-launcher\`
- **macOS:** `~/Library/Application Support/nova-launcher/`  
- **Linux:** `~/.config/nova-launcher/`

Game files are stored in:
- **Default:** `~/.nova-launcher/`

## Known Limitations

- **Forge/Fabric support**: The UI supports selecting these loaders, but full Forge/Fabric installer integration (running their Java installers) requires additional implementation. Vanilla download works completely.
- **Asset downloads**: For performance, only the first 500 assets are downloaded by default. The game will download remaining assets on first launch.
- **Java detection**: Java path must be configured manually in Settings if it's not in your system PATH.

## Microsoft App Registration

The launcher uses the community Xbox Live client ID (`00000000402b5328`). For your own launcher, register an app at the [Azure Portal](https://portal.azure.com) and update `CLIENT_ID` in `auth-manager.js`.

## License

MIT License — Free to use and modify.

---

*Nova Launcher is not affiliated with Mojang Studios or Microsoft. Minecraft® is a trademark of Mojang AB.*
