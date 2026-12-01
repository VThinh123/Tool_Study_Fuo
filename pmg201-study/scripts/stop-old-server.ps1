param([Parameter(Mandatory=$true)][string]$AppDirectory,[int]$MinimumVersion=6,[int]$Port=4173)
$ErrorActionPreference='Stop'
$resolvedApp=[IO.Path]::GetFullPath($AppDirectory)
if(!(Test-Path -LiteralPath (Join-Path $resolvedApp 'server.cjs'))){throw 'Tool directory is invalid.'}
try{$health=Invoke-RestMethod -Uri ("http://127.0.0.1:"+$Port+"/api/health") -TimeoutSec 2}catch{exit 0}
if($health.app -ne 'study-folders' -or $health.version -ge $MinimumVersion){exit 0}
if($health.busy){throw 'The study tool is importing images. Wait for the import to finish before updating.'}
$connections=@(Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort $Port -State Listen)
if($connections.Count -ne 1){throw 'Cannot identify the previous study server.'}
$target=Get-CimInstance Win32_Process -Filter "ProcessId = $($connections[0].OwningProcess)"
if(!$target -or $target.Name -ne 'node.exe' -or $target.CommandLine -notmatch '(?:^|[\\/\s"''])server\.cjs(?:["'']|\s|$)'){throw 'The process is not the study tool server.'}
Stop-Process -Id $target.ProcessId
