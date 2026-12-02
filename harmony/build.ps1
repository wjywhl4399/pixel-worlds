param(
    [Parameter(Mandatory = $true)] [string] $DevEcoHome,
    [ValidateSet('debug', 'release')] [string] $Mode = 'debug',
    [ValidateSet('hap', 'app')] [string] $Package = 'hap'
)

$ErrorActionPreference = 'Stop'
$toolchain = (Resolve-Path -LiteralPath $DevEcoHome).Path
$node = Join-Path $toolchain 'tools\node\node.exe'
$hvigor = Join-Path $toolchain 'tools\hvigor\bin\hvigorw.js'
$java = Join-Path $toolchain 'jbr'
$sdk = Join-Path $toolchain 'sdk'
foreach ($required in @($node, $hvigor, (Join-Path $java 'bin\java.exe'))) {
    if (!(Test-Path -LiteralPath $required)) {
        throw "Missing DevEco tool: $required"
    }
}

& $node (Join-Path $PSScriptRoot 'tools\package-web.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Unable to package the offline gallery.' }

$previousPath = $env:Path
$previousJava = $env:JAVA_HOME
$previousSdk = $env:DEVECO_SDK_HOME
try {
    $env:JAVA_HOME = $java
    $env:DEVECO_SDK_HOME = $sdk
    $env:Path = "$(Join-Path $toolchain 'tools\node');$(Join-Path $toolchain 'tools\ohpm\bin');$previousPath"
    Push-Location $PSScriptRoot
    try {
        if ($Package -eq 'app') {
            & $node $hvigor --mode project -p product=default -p "buildMode=$Mode" assembleApp --no-daemon
        } else {
            & $node $hvigor --mode module -p module=entry@default -p product=default -p "buildMode=$Mode" assembleHap --no-daemon
        }
        if ($LASTEXITCODE -ne 0) { throw "$Package build failed." }
    } finally {
        Pop-Location
    }
} finally {
    $env:Path = $previousPath
    $env:JAVA_HOME = $previousJava
    $env:DEVECO_SDK_HOME = $previousSdk
}
