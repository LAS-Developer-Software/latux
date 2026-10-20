const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

function activate(context) {

    vscode.commands.registerCommand('latux.openOverleaf', () => {

        const panel = vscode.window.createWebviewPanel(
            'latuxOverleaf',
            'Overleaf CE',
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        const htmlPath = path.join(context.extensionPath, 'media', 'index.html');
        panel.webview.html = fs.readFileSync(htmlPath, 'utf8');
    });

    vscode.window.registerWebviewViewProvider(
        'latuxOverleafView',
        {
            resolveWebviewView(webviewView) {
                webviewView.webview.options = { enableScripts: true };
                webviewView.webview.html = `
                    <button onclick="vscode.postMessage({cmd:'open'})">
                        Overleaf öffnen
                    </button>
                    <script>
                        const vscode = acquireVsCodeApi();
                    </script>
                `;
                webviewView.webview.onDidReceiveMessage(msg => {
                    if (msg.cmd === 'open') {
                        vscode.commands.executeCommand('latux.openOverleaf');
                    }
                });
            }
        }
    );
}

module.exports = { activate };
