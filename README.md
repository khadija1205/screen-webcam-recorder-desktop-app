# Screen & Webcam Recorder

A desktop application built with Electron and TypeScript for recording screen and webcam independently.

## Features

- Record any screen or window
- Optional webcam recording
- Live recording timer
- Organized session-based storage
- Independent start/stop controls
- Recording completion screen

## Requirements

- Node.js (v16 or higher)
- npm

## Installation

```bash
# Clone the repository
git clone https://github.com/khadija1205/screen-webcam-recorder-desktop-app
cd screen-webcam-recorder-desktop-app

# Install dependencies
npm install
```

## Usage

```bash
# Build and run the application
npm start
```

## How It Works

1. **Enter session name** (optional) - Used as folder name
2. **Load screens** - View all available screens and windows
3. **Select source** - Click on the screen/window you want to record
4. **Start recording** - Record screen and/or webcam independently
5. **Stop recording** - Saves to `Videos/<session-name>` folder
6. **Open folder** - Access your recordings directly from the app

## Tech Stack

- **Electron** - Desktop app framework
- **TypeScript** - Type-safe development
- **MediaRecorder API** - Native recording
- **HTML/CSS** - Modern UI

## Privacy & Security

- All recordings stored locally on your machine
- No network connections or data transmission
- No telemetry or tracking

## Known Limitations

- Recording format: WebM (VP9 codec)
- No audio recording from screen
- No pause/resume functionality
- Recordings must be manually deleted

## Development

```bash
# Build TypeScript
npm run build

# Start the app
npm start
```
