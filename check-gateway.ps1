param([Parameter(Mandatory=$true)][string]$GatewayOrigin)
$ErrorActionPreference = 'Stop'
$uri = [System.Uri]$GatewayOrigin
if ($uri.Scheme -notin @('http','https') -or $uri.UserInfo) { throw 'Provide a valid gateway origin without credentials.' }
Write-Host "Client hostname: $(hostname)"
Test-NetConnection -ComputerName $uri.Host -Port $uri.Port
$base=$uri.GetLeftPart([System.UriPartial]::Authority)
$menu=Invoke-RestMethod "$base/api/v1/menu" -TimeoutSec 10
Write-Host "Menu items returned: $(@($menu.items).Count)"
$display=Invoke-RestMethod "$base/api/v1/display/orders" -TimeoutSec 10
$display | ConvertTo-Json -Depth 5
Write-Host 'Read-only gateway checks completed.'

