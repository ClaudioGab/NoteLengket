param(
    [string]$BackendJar = (Join-Path $PSScriptRoot '../src/backend/target/stickydesk-backend-0.1.0-SNAPSHOT.jar'),
    [string]$OutputDirectory = (Join-Path $PSScriptRoot '../src/backend/target/desktop-resources')
)

$ErrorActionPreference = 'Stop'
if (-not $env:JAVA_HOME) {
    throw 'Set JAVA_HOME ke JDK 25 sebelum membuat runtime.'
}
$jlink = Join-Path $env:JAVA_HOME 'bin/jlink.exe'
$jmods = Join-Path $env:JAVA_HOME 'jmods'
if (-not (Test-Path -LiteralPath $jlink) -or -not (Test-Path -LiteralPath $jmods)) {
    throw 'jlink atau jmods tidak ditemukan di JAVA_HOME.'
}
if (-not (Test-Path -LiteralPath $BackendJar -PathType Leaf)) {
    throw 'JAR backend belum ada. Jalankan build Maven terlebih dahulu.'
}
if (Test-Path -LiteralPath $OutputDirectory) {
    throw 'Folder output sudah ada. Jalankan clean verify Maven untuk membuat ulang output di target.'
}

$output = [IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Path $output | Out-Null
$runtime = Join-Path $output 'runtime'
& $jlink --module-path $jmods --add-modules 'java.se,jdk.unsupported,jdk.crypto.ec,jdk.zipfs,jdk.management,jdk.charsets,jdk.localedata' --strip-debug --no-header-files --no-man-pages --output $runtime
if ($LASTEXITCODE -ne 0) {
    throw 'Pembuatan runtime Java gagal. Periksa output jlink.'
}
$backend = Join-Path $output 'backend'
New-Item -ItemType Directory -Path $backend | Out-Null
Copy-Item -LiteralPath $BackendJar -Destination (Join-Path $backend 'stickydesk-backend-0.1.0-SNAPSHOT.jar')
Write-Output ("Resources siap di " + $output)
