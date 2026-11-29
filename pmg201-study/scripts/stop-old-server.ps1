param([Parameter(Mandatory=$true)][string]$AppDirectory,[int]$MinimumVersion=4)
$ErrorActionPreference='Stop'
$resolvedApp=[IO.Path]::GetFullPath($AppDirectory)
if(!(Test-Path -LiteralPath (Join-Path $resolvedApp 'server.cjs'))){throw 'Tool directory is invalid.'}
try{$health=Invoke-RestMethod -Uri 'http://127.0.0.1:4173/api/health' -TimeoutSec 2}catch{exit 0}
if($health.app -ne 'study-folders' -or $health.version -ge $MinimumVersion){exit 0}
$connections=@(Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 4173 -State Listen)
if($connections.Count -ne 1){throw 'Cannot identify the previous study server.'}
$target=Get-CimInstance Win32_Process -Filter "ProcessId = $($connections[0].OwningProcess)"
if(!$target -or $target.Name -ne 'node.exe' -or $target.CommandLine -notmatch '(?:^|[\\/\s"''])server\.cjs(?:["'']|\s|$)'){throw 'The process is not the study tool server.'}
Stop-Process -Id $target.ProcessId
