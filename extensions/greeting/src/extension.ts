import * as vscode from 'vscode';

const CONFIG_KEY = 'greeting.userName';

async function getUserName(): Promise<string | undefined> {
	const config = vscode.workspace.getConfiguration();
	return config.get<string>(CONFIG_KEY);
}

async function setUserName(name: string): Promise<void> {
	const config = vscode.workspace.getConfiguration();
	await config.update(CONFIG_KEY, name, vscode.ConfigurationTarget.Global);
}

async function showWelcomeMessage(): Promise<void> {
	let userName = await getUserName();
	const returningUser = Boolean(userName);

	if (!userName) {
		// First time: ask for name
		const inputName = await vscode.window.showInputBox({
			prompt: 'Wie möchtest du genannt werden? / What\'s your name?',
			placeHolder: 'Max Mustermann',
			ignoreFocusOut: true,
		});

		userName = inputName?.trim();
		if (!userName) {
			return; // User cancelled
		}
		await setUserName(userName);
	}

	const message = returningUser
		? `Willkommen zurück, ${userName}! 👋`
		: `Willkommen, ${userName}! 👋`;
	vscode.window.showInformationMessage(message);
}

async function changeUserName(): Promise<void> {
	const currentName = await getUserName();
	const newName = await vscode.window.showInputBox({
		prompt: 'Gib deinen neuen Namen ein / Enter your new name',
		value: currentName || '',
		placeHolder: 'Max Mustermann',
		ignoreFocusOut: true,
	});

	const trimmedName = newName?.trim();
	if (trimmedName) {
		await setUserName(trimmedName);
		vscode.window.showInformationMessage(`Name aktualisiert: ${trimmedName}`);
	}
}

export function activate(context: vscode.ExtensionContext) {
	console.log('Greeting extension is now active');

	// Show welcome on startup
	showWelcomeMessage();

	// Register commands
	const showWelcomeDisposable = vscode.commands.registerCommand(
		'greeting.showWelcome',
		showWelcomeMessage
	);

	const changeNameDisposable = vscode.commands.registerCommand(
		'greeting.changeName',
		changeUserName
	);

	context.subscriptions.push(showWelcomeDisposable, changeNameDisposable);
}

export function deactivate() {
	console.log('Greeting extension is now deactivated');
}
