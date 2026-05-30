param(
  [string]$Version = "0.1.0",
  [string]$GoExe = "C:\Program Files\Go\bin\go.exe",
  [switch]$InstallService
)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$daemonDir = Resolve-Path (Join-Path $scriptDir "..\..")
$outDir = Join-Path $daemonDir "dist\windows-x64"
$stageDir = Join-Path $daemonDir ".artifacts\windows-msi"

New-Item -ItemType Directory -Force -Path $outDir | Out-Null
New-Item -ItemType Directory -Force -Path $stageDir | Out-Null

if (-not (Test-Path -LiteralPath $GoExe)) {
  throw "Go executable not found at: $GoExe"
}

$wixCmd = Get-Command wix -ErrorAction SilentlyContinue
if (-not $wixCmd) {
  throw "WiX CLI not found. Install with: dotnet tool install --global wix"
}

Write-Host "Building mergecostd.exe..."
Push-Location $daemonDir
try {
  & $GoExe build -o (Join-Path $stageDir "mergecostd.exe") .\cmd\mergecostd
} finally {
  Pop-Location
}

Copy-Item -LiteralPath (Join-Path $scriptDir "config.yaml.sample") -Destination (Join-Path $stageDir "config.yaml.sample") -Force
Copy-Item -LiteralPath (Join-Path $scriptDir "config.yaml") -Destination (Join-Path $stageDir "config.yaml") -Force

$wxsPath = Join-Path $scriptDir "Product.wxs"
$msiPath = Join-Path $outDir "mergecostd-$Version-windows-x64.msi"
if ($InstallService) {
  $msiPath = Join-Path $outDir "mergecostd-$Version-windows-x64-service.msi"
}

Write-Host "Building MSI..."
$serviceFlag = if ($InstallService) { 1 } else { 0 }
& wix build $wxsPath -d Version=$Version -d SourceDir=$stageDir -d InstallService=$serviceFlag -o $msiPath

Write-Host ""
Write-Host "MSI generated:"
Write-Host $msiPath
