class RecorderApp {
    // DOM Elements
    private elements = {
        loadSourcesBtn: document.getElementById('loadSources') as HTMLButtonElement,
        sourcesContainer: document.getElementById('sources')!,
        preview: document.getElementById('preview') as HTMLVideoElement,
        screenStartBtn: document.getElementById('startRecord') as HTMLButtonElement,
        screenStopBtn: document.getElementById('stopRecord') as HTMLButtonElement,
        webcamPreview: document.getElementById('webcamPreview') as HTMLVideoElement,
        enableWebcamBtn: document.getElementById('enableWebcam') as HTMLButtonElement,
        webcamStartBtn: document.getElementById('startWebcam') as HTMLButtonElement,
        webcamStopBtn: document.getElementById('stopWebcam') as HTMLButtonElement,
        screenTimer: document.getElementById('screenTimer')!,
        screenTime: document.getElementById('screenTime')!,
        webcamTimer: document.getElementById('webcamTimer')!,
        webcamTime: document.getElementById('webcamTime')!,
        sessionNameInput: document.getElementById('sessionName') as HTMLInputElement,
        completionSection: document.getElementById('completionSection')!,
        savedFolderName: document.getElementById('savedFolderName')!,
        openFolderBtn: document.getElementById('openFolderBtn') as HTMLButtonElement,
        newSessionBtn: document.getElementById('newSessionBtn') as HTMLButtonElement
    };

    private screenRecorder = {
        stream: null as MediaStream | null,
        recorder: null as MediaRecorder | null,
        chunks: [] as BlobPart[],
        isRecording: false,
        timerInterval: null as NodeJS.Timeout | null,
        startTime: 0
    };

    private webcamRecorder = {
        stream: null as MediaStream | null,
        recorder: null as MediaRecorder | null,
        chunks: [] as BlobPart[],
        isRecording: false,
        timerInterval: null as NodeJS.Timeout | null,
        startTime: 0
    };

    // Session State
    private session = {
        id: null as string | null,
        folderName: null as string | null,
        folderPath: null as string | null
    };

    constructor() {
        this.initEventListeners();
        this.updateButtons();
    }

    private initEventListeners() {
        this.elements.loadSourcesBtn.addEventListener('click', () => this.loadSources());
        this.elements.screenStartBtn.addEventListener('click', () => this.startScreenRecording());
        this.elements.screenStopBtn.addEventListener('click', () => this.stopScreenRecording());
        this.elements.enableWebcamBtn.addEventListener('click', () => this.enableWebcam());
        this.elements.webcamStartBtn.addEventListener('click', () => this.startWebcamRecording());
        this.elements.webcamStopBtn.addEventListener('click', () => this.stopWebcamRecording());
        this.elements.openFolderBtn.addEventListener('click', () => this.openFolder());
        this.elements.newSessionBtn.addEventListener('click', () => this.startNewSession());
        window.addEventListener('beforeunload', (e) => this.handleBeforeUnload(e));
    }

    private updateButtons() {
        this.elements.screenStartBtn.disabled = !this.screenRecorder.stream || this.screenRecorder.isRecording;
        this.elements.screenStopBtn.disabled = !this.screenRecorder.isRecording;
        this.elements.enableWebcamBtn.disabled = !!this.webcamRecorder.stream;
        this.elements.webcamStartBtn.disabled = !this.webcamRecorder.stream || this.webcamRecorder.isRecording;
        this.elements.webcamStopBtn.disabled = !this.webcamRecorder.isRecording;
    }

    private async loadSources() {
        const sources = await window.api.getSources();
        this.elements.sourcesContainer.innerHTML = '';

        sources.forEach((src) => {
            const div = document.createElement('div');
            div.style.cssText =
                'cursor: pointer; border: 2px solid transparent; padding: 10px; margin: 5px; display: inline-block;';
            div.innerHTML = `<p>${src.name}</p><img src="${src.thumbnail}" width="300"/>`;
            div.onclick = () => this.selectSource(src.id, div);
            this.elements.sourcesContainer.appendChild(div);
        });
    }

    private async selectSource(sourceId: string, element: HTMLDivElement) {
        this.elements.sourcesContainer.querySelectorAll('div').forEach((d) => {
            (d as HTMLElement).style.border = '2px solid transparent';
        });

        element.style.border = '2px solid blue';

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: false,
                video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: sourceId } } as any
            });
            this.screenRecorder.stream = stream;
            this.elements.preview.srcObject = stream;
            this.updateButtons();
        } catch (err) {
            console.error('Error selecting source:', err);
            alert('Failed to access screen/window');
        }
    }

    private async startScreenRecording() {
        if (!this.screenRecorder.stream) {
            alert('No screen selected');
            return;
        }

        await this.ensureSession();

        this.screenRecorder.chunks = [];
        this.screenRecorder.recorder = new MediaRecorder(this.screenRecorder.stream, {
            mimeType: 'video/webm; codecs=vp9'
        });

        this.screenRecorder.recorder.ondataavailable = (e) => {
            if (e.data.size > 0) this.screenRecorder.chunks.push(e.data);
        };

        this.screenRecorder.recorder.onerror = (e) => {
            console.error('Screen recorder error:', e);
            alert('Screen recording failed');
        };

        this.screenRecorder.recorder.onstop = () => this.saveScreenRecording();
        this.screenRecorder.recorder.start();

        this.screenRecorder.isRecording = true;
        this.elements.screenStartBtn.textContent = ' Recording Screen...';
        this.startTimer('screen');
        this.updateButtons();
    }

    private stopScreenRecording() {
        this.screenRecorder.recorder?.stop();
        this.screenRecorder.isRecording = false;
        this.elements.screenStartBtn.textContent = 'Start Screen Recording';
        this.stopTimer('screen');
        this.updateButtons();
    }

    private async startWebcamRecording() {
        if (!this.webcamRecorder.stream) {
            alert('Enable webcam first');
            return;
        }

        await this.ensureSession();

        this.webcamRecorder.chunks = [];
        this.webcamRecorder.recorder = new MediaRecorder(this.webcamRecorder.stream, {
            mimeType: 'video/webm; codecs=vp9'
        });

        this.webcamRecorder.recorder.ondataavailable = (e) => {
            if (e.data.size > 0) this.webcamRecorder.chunks.push(e.data);
        };

        this.webcamRecorder.recorder.onerror = (e) => {
            console.error('Webcam recorder error:', e);
            alert('Webcam recording failed');
        };

        this.webcamRecorder.recorder.onstop = () => this.saveWebcamRecording();
        this.webcamRecorder.recorder.start();

        this.webcamRecorder.isRecording = true;
        this.elements.webcamStartBtn.textContent = ' Recording Webcam...';
        this.startTimer('webcam');
        this.updateButtons();
    }

    private stopWebcamRecording() {
        this.webcamRecorder.recorder?.stop();
        this.webcamRecorder.isRecording = false;
        this.elements.webcamStartBtn.textContent = 'Start Webcam Recording';
        this.stopTimer('webcam');
        this.updateButtons();
    }

    private async enableWebcam() {
        try {
            this.webcamRecorder.stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: false
            });
            this.elements.webcamPreview.srcObject = this.webcamRecorder.stream;
            this.updateButtons();
        } catch (err) {
            alert('Camera permission denied or not available');
            console.error(err);
        }
    }

    private async ensureSession() {
        if (!this.session.id) {
            const sessionName = this.elements.sessionNameInput.value.trim();
            const result = await window.api.startSession(sessionName || undefined);
            this.session.id = result.sessionId;
            this.session.folderName = result.folderName;
            this.elements.sessionNameInput.disabled = true;
        }
    }

    private startTimer(type: 'screen' | 'webcam') {
        const recorder = type === 'screen' ? this.screenRecorder : this.webcamRecorder;
        const timerDisplay = type === 'screen' ? this.elements.screenTimer : this.elements.webcamTimer;
        const timeSpan = type === 'screen' ? this.elements.screenTime : this.elements.webcamTime;

        recorder.startTime = 0;
        timerDisplay.style.display = 'block';
        timeSpan.textContent = '00:00';

        recorder.timerInterval = setInterval(() => {
            recorder.startTime++;
            timeSpan.textContent = this.formatTime(recorder.startTime);
        }, 1000);
    }

    private stopTimer(type: 'screen' | 'webcam') {
        const recorder = type === 'screen' ? this.screenRecorder : this.webcamRecorder;
        const timerDisplay = type === 'screen' ? this.elements.screenTimer : this.elements.webcamTimer;

        if (recorder.timerInterval) {
            clearInterval(recorder.timerInterval);
            recorder.timerInterval = null;
        }
        timerDisplay.style.display = 'none';
    }

    private formatTime(seconds: number): string {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    private async saveScreenRecording() {
        if (this.screenRecorder.chunks.length === 0) {
            console.warn('No screen data recorded');
            return;
        }

        const blob = new Blob(this.screenRecorder.chunks);
        const buffer = await blob.arrayBuffer();

        try {
            const path = await window.api.saveFile({ buffer, name: 'screen.webm' });
            this.extractFolderPath(path);

            if (!this.webcamRecorder.isRecording) {
                this.completeSession();
            }
        } catch (err) {
            console.error('Failed to save screen recording:', err);
            alert('Failed to save screen recording');
        }
    }

    private async saveWebcamRecording() {
        if (this.webcamRecorder.chunks.length === 0) {
            console.warn('No webcam data recorded');
            return;
        }

        const blob = new Blob(this.webcamRecorder.chunks);
        const buffer = await blob.arrayBuffer();

        try {
            const path = await window.api.saveFile({ buffer, name: 'webcam.webm' });
            this.extractFolderPath(path);

            if (!this.screenRecorder.isRecording) {
                this.completeSession();
            }
        } catch (err) {
            console.error('Failed to save webcam recording:', err);
            alert('Failed to save webcam recording');
        }
    }

    private extractFolderPath(filePath: string) {
        const lastBackslash = filePath.lastIndexOf('\\');
        const lastSlash = filePath.lastIndexOf('/');
        const lastSeparator = Math.max(lastBackslash, lastSlash);

        if (lastSeparator > 0) {
            this.session.folderPath = filePath.substring(0, lastSeparator);
        }
    }

    private completeSession() {
        if (this.session.folderName && this.session.folderPath) {
            this.showCompletionScreen(this.session.folderName, this.session.folderPath);
        }

        this.session.id = null;
        this.session.folderName = null;
        this.elements.sessionNameInput.disabled = false;
        this.elements.sessionNameInput.value = '';
    }

    private showCompletionScreen(folderName: string, folderPath: string) {
        this.elements.completionSection.style.display = 'block';
        this.elements.savedFolderName.textContent = folderName;
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    private async openFolder() {
        if (this.session.folderPath) {
            await window.api.openFolder(this.session.folderPath);
        }
    }

    private startNewSession() {
        this.elements.completionSection.style.display = 'none';
        this.elements.sessionNameInput.value = '';
        this.elements.sessionNameInput.disabled = false;
        this.session.folderPath = null;

        this.elements.preview.srcObject = null;
        this.elements.webcamPreview.srcObject = null;

        this.screenRecorder.stream?.getTracks().forEach((track) => track.stop());
        this.webcamRecorder.stream?.getTracks().forEach((track) => track.stop());
        this.screenRecorder.stream = null;
        this.webcamRecorder.stream = null;

        this.updateButtons();
    }

    private handleBeforeUnload(e: BeforeUnloadEvent) {
        if (this.screenRecorder.isRecording || this.webcamRecorder.isRecording) {
            if (this.screenRecorder.recorder) {
                this.screenRecorder.recorder.stop();
                this.stopTimer('screen');
            }
            if (this.webcamRecorder.recorder) {
                this.webcamRecorder.recorder.stop();
                this.stopTimer('webcam');
            }

            const message = 'Recording in progress. The app will attempt to save your recordings.';
            e.returnValue = message;
            return message;
        }

        this.screenRecorder.stream?.getTracks().forEach((track) => track.stop());
        this.webcamRecorder.stream?.getTracks().forEach((track) => track.stop());

        if (this.screenRecorder.timerInterval) clearInterval(this.screenRecorder.timerInterval);
        if (this.webcamRecorder.timerInterval) clearInterval(this.webcamRecorder.timerInterval);
    }
}

new RecorderApp();
