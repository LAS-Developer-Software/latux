import * as vscode from 'vscode';
import * as DiscordRPC from 'discord-rpc';

// Ersetze diese ID mit deiner Application ID aus dem Discord Developer Portal
const CLIENT_ID = '1554432176165097482';

let rpcClient: DiscordRPC.Client | null = null;
let startTimestamp: Date | null = null;

export function activate(context: vscode.ExtensionContext) {
    startTimestamp = new Date();
    initDiscordRPC();

    // Event: Workspace-Ordner hat sich geändert
    const workspaceListener = vscode.workspace.onDidChangeWorkspaceFolders(() => {
        updatePresence();
    });

    // Event: Aktiver Editor hat gewechselt (optional, um zu sehen welche Datei offen ist)
    const editorListener = vscode.window.onDidChangeActiveTextEditor(() => {
        updatePresence();
    });

    context.subscriptions.push(workspaceListener, editorListener);
}

function initDiscordRPC() {
    rpcClient = new DiscordRPC.Client({ transport: 'ipc' });

    rpcClient.on('ready', () => {
        updatePresence();
    });

    rpcClient.login({ clientId: CLIENT_ID }).catch(err => {
        console.error('Discord RPC Fehler beim Verbinden:', err);
    });
}

function updatePresence() {
    if (!rpcClient) return;

    // Aktuellen Workspace-/Projektnamen auslesen
    const workspaceName = vscode.workspace.name || 'Kein Projekt geöffnet';
    
    // Optional: Aktuelle Datei auslesen
    const activeEditor = vscode.window.activeTextEditor;
    const fileName = activeEditor ? activeEditor.document.fileName.split(/[\\/]/).pop() : null;

    const detailsText = `Working on ${workspaceName}`;
    const stateText = fileName ? `Editing ${fileName}` : 'Browsing files';

    rpcClient.setActivity({
        details: detailsText,
        state: stateText,
        startTimestamp: startTimestamp || undefined,
        largeImageKey: 'app_logo', // Name des Assets im Discord Dev Portal (falls hochgeladen)
        largeImageText: 'My Custom IDE',
        instance: false,
    }).catch(err => console.error('Discord RPC Update Fehler:', err));
}

export function deactivate() {
    if (rpcClient) {
        rpcClient.clearActivity();
        rpcClient.destroy();
    }
}