import { createHash } from 'crypto';
import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

function runCompiler(command: string, args: string[], cwd: string): Promise<string> {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, { cwd, windowsHide: true });
		let output = '';

		child.stdout.on('data', chunk => output += chunk.toString());
		child.stderr.on('data', chunk => output += chunk.toString());
		child.on('error', reject);
		child.on('close', code => {
			if (code === 0) {
				resolve(output);
			} else {
				reject(new Error(`${command} exited with code ${code}.\n${output}`));
			}
		});
	});
}

function isCommandNotFound(error: unknown): boolean {
	return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'ENOENT';
}

async function compileLatex(filePath: string, outputDirectory: string): Promise<string> {
	const cwd = path.dirname(filePath);
	const config = vscode.workspace.getConfiguration('latex');
	const latexmkPath = config.get<string>('latexmkPath', 'latexmk');
	const pdflatexPath = config.get<string>('pdflatexPath', 'pdflatex');
	const latexmkArgs = ['-pdf', '-interaction=nonstopmode', '-synctex=1', `-outdir=${outputDirectory}`, filePath];

	try {
		return await runCompiler(latexmkPath || 'latexmk', latexmkArgs, cwd);
	} catch (error) {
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
	return runCompiler(pdflatexPath || 'pdflatex', pdflatexArgs, cwd);
}

async function previewCurrentFile(context: vscode.ExtensionContext, output: vscode.OutputChannel): Promise<void> {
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
	const fileId = createHash('sha1').update(document.uri.toString()).digest('hex');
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
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			output.appendLine(message);
			const compilerMissing = isCommandNotFound(error);
			const action = await vscode.window.showErrorMessage(
				compilerMissing
					? 'Kein LaTeX-Compiler gefunden. Installiere MiKTeX/TeX Live oder setze latex.latexmkPath bzw. latex.pdflatexPath auf den vollständigen .exe-Pfad.'
					: 'LaTeX-Kompilierung fehlgeschlagen. Details stehen im LaTeX-Output.',
				compilerMissing ? 'Compilerpfade einstellen' : 'Output anzeigen'
			);
			if (action === 'Compilerpfade einstellen') {
				await vscode.commands.executeCommand('workbench.action.openSettings', '@ext:vscode.latex');
			} else if (action) {
				output.show(true);
			}
		}
	});
}

export function activate(context: vscode.ExtensionContext): void {
	const output = vscode.window.createOutputChannel('LaTeX');
	const previewCommand = vscode.commands.registerCommand(
		'latex.preview',
		() => previewCurrentFile(context, output)
	);
	context.subscriptions.push(output, previewCommand);
}
