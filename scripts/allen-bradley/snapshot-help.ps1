param(
    [Parameter(Mandatory = $true)][string]$OutputDirectory,
    [string]$InstallRoot = (Join-Path ${env:ProgramFiles(x86)} 'Rockwell Software\Studio 5000\Logix Designer\ENU')
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.IO.Compression.FileSystem
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$manifest = Join-Path $OutputDirectory 'snapshots.json'
if (Test-Path -LiteralPath $manifest) { throw "Refusing to overwrite $manifest" }
$snapshots = @()
foreach ($installation in (Get-ChildItem -LiteralPath $InstallRoot -Directory | Sort-Object Name)) {
    if ($installation.Name -notmatch '^v\d+$') { continue }
    $helpRoot = Join-Path $installation.FullName 'Bin\Help\ENU\rs5000'
    if (-not (Test-Path -LiteralPath $helpRoot -PathType Container)) { continue }
    $archive = Join-Path $OutputDirectory ($installation.Name + '.zip')
    if (Test-Path -LiteralPath $archive) { throw "Refusing to overwrite $archive" }
    [System.IO.Compression.ZipFile]::CreateFromDirectory(
        $helpRoot, $archive, [System.IO.Compression.CompressionLevel]::Fastest, $false
    )
    $snapshots += [pscustomobject]@{
        version = $installation.Name
        archive = $installation.Name + '.zip'
        sha256 = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
        bytes = (Get-Item -LiteralPath $archive).Length
    }
}
if ($snapshots.Count -eq 0) { throw 'No installed English Logix Designer HTML help roots found' }
$snapshots | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $manifest -Encoding UTF8
$snapshots | ConvertTo-Json -Depth 4
