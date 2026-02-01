export {};

declare global {
    interface Window {
        api: {
            getSources: () => Promise<any[]>;
            startSession: (sessionName?: string) => Promise<{ sessionId: string; folderName: string }>;
            saveFile: (data: { buffer: ArrayBuffer; name: string }) => Promise<string>;
            openFolder: (folderPath: string) => Promise<void>;
        };
    }
}
