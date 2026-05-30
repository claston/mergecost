# Windows MSI Packaging (mergecostd)

This folder provides a first MSI packaging scaffold for `mergecostd`.

## Prerequisites

- Go installed (for building `mergecostd.exe`)
- .NET SDK installed
- WiX v4 CLI installed:

```powershell
dotnet tool install --global wix
```

## Build MSI

From this directory:

```powershell
.\build-msi.ps1 -Version 0.1.0
```

Optional service-enabled MSI:

```powershell
.\build-msi.ps1 -Version 0.1.0 -InstallService
```

Output:

```text
daemon\mergecostd\dist\windows-x64\mergecostd-0.1.0-windows-x64.msi
```

## What the MSI installs

- `mergecostd.exe` to `C:\Program Files\MergeCost\`
- `config.yaml` to `C:\ProgramData\MergeCost\`
- `config.yaml.sample` to `C:\ProgramData\MergeCost\`

If built with `-InstallService`, it also registers:

- Windows service name: `MergeCostDaemon`
- Start type: Manual (`demand`)
- Command: `mergecostd.exe serve --config "C:\ProgramData\MergeCost\config.yaml"`

## Notes

- For production release, add Authenticode signing to the MSI and executable.
