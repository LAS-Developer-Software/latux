"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = void 0;
const crypto_1 = require("crypto");
const child_process_1 = require("child_process");
const fs = require("fs");
const path = require("path");
const vscode = require("vscode");
function runCompiler(command, args, cwd) {
    return new Promise((resolve, reject) => {
        const child = (0, child_process_1.spawn)(command, args, { cwd, windowsHide: true });
        let output = '';
        child.stdout.on('data', chunk => output += chunk.toString());
        child.stderr.on('data', chunk => output += chunk.toString());
        child.on('error', reject);
        child.on('close', code => {
            if (code === 0) {
                resolve(output);
            }
            else {
                reject(new Error(`${command} exited with code ${code}.\n${output}`));
            }
        });
    });
}
function isCommandNotFound(error) {
    return typeof error === 'object' && error !== null && error.code === 'ENOENT';
}
async function compileLatex(filePath, outputDirectory) {
    const cwd = path.dirname(filePath);
    const latexmkArgs = ['-pdf', '-interaction=nonstopmode', '-synctex=1', `-outdir=${outputDirectory}`, filePath];
    try {
        return await runCompiler('latexmk', latexmkArgs, cwd);
    }
    catch (error) {
        if (!isCommandNotFound(error)) {
            throw error;
        }
    }
    const pdflatexArgs = [
        '-interaction=nonstopmode',
        '-synctex=1',
        `-output-directory=${outputDirectory}`,
        filePath
    ];
    return runCompiler('pdflatex', pdflatexArgs, cwd);
}
async function previewCurrentFile(context, output) {
    const document = vscode.window.activeTextEditor?.document;
    if (!document) {
        vscode.window.showWarningMessage('Kein LaTeX-Dokument geöffnet.');
        return;
    }
    const extension = path.extname(document.uri.fsPath).toLowerCase();
    if (document.uri.scheme !== 'file' || !['.tex', '.ltx', '.latex'].includes(extension)) {
        vscode.window.showWarningMessage('Die Vorschau unterstützt lokale .tex-, .ltx- und .latex-Dateien.');
        return;
    }
    if (!await document.save()) {
        return;
    }
    const filePath = document.uri.fsPath;
    const fileId = (0, crypto_1.createHash)('sha1').update(document.uri.toString()).digest('hex');
    const outputDirectory = path.join(context.globalStorageUri.fsPath, fileId);
    const pdfPath = path.join(outputDirectory, `${path.basename(filePath, extension)}.pdf`);
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: `Erstelle PDF-Vorschau: ${path.basename(filePath)}`,
        cancellable: false
    }, async () => {
        try {
            await fs.promises.mkdir(outputDirectory, { recursive: true });
            const compilerOutput = await compileLatex(filePath, outputDirectory);
            output.appendLine(compilerOutput);
            await vscode.commands.executeCommand('vscode.open', vscode.Uri.file(pdfPath));
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            output.appendLine(message);
            const action = await vscode.window.showErrorMessage('LaTeX-Kompilierung fehlgeschlagen. Installiere latexmk oder pdflatex; Details stehen im LaTeX-Output.', 'Output anzeigen');
            if (action) {
                output.show(true);
            }
        }
    });
}
function activate(context) {
    const output = vscode.window.createOutputChannel('LaTeX');
    const previewCommand = vscode.commands.registerCommand('latex.preview', () => previewCurrentFile(context, output));
    context.subscriptions.push(output, previewCommand);
}
exports.activate = activate;
//# sourceMappingURL=extension.js.map