[Setup]
AppName=Latux Studio
AppVersion=1.0.0
DefaultDirName={localappdata}\Latux Studio
DefaultGroupName=Latux Studio
OutputDir=.
OutputBaseFilename=LatuxStudioInstaller
Compression=lzma
SolidCompression=yes

; --- User Installer (keine Admin-Rechte) ---
PrivilegesRequired=lowest

; --- Grünes Setup-Design ---
WizardStyle=modern
WizardImageStretch=yes
BackColor=$0030A000        ; Dunkelgrün
BackColor2=$0060C000       ; Hellgrün (Verlauf)
BackColorDirection=topbottom
WindowResizable=yes

[Files]
Source: "C:\Users\joban\VSCode-win32-x64\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Latux Studio"; Filename: "{app}\Latux - Latex code Editor.exe"
Name: "{userdesktop}\Latux Studio"; Filename: "{app}\Latux - Latex code Editor.exe"


[Run]
Filename: "{app}\Latux - Latex code Editor.exe"; Description: "Latux Studio starten"; Flags: nowait postinstall skipifsilent

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Explorer\Taskband"; \
ValueType: string; ValueName: "FavoritesResolve"; ValueData: "{app}\Latux - Latex code Editor.exe"
