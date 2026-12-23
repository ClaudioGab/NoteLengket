$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $env:JAVA_HOME) {
    throw 'Set JAVA_HOME ke JDK 25 sebelum membuat installer.'
}
if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) {
    throw 'Maven tidak ditemukan. Tambahkan mvn ke PATH sebelum membuat installer.'
}

Push-Location $root
$previousResources = $env:STICKYDESK_DESKTOP_RESOURCES
try {
    # Folder terpisah menjaga backend pengembangan tetap berjalan.
    $build = Join-Path $root ('target/windows-build-' + [guid]::NewGuid().ToString('N'))
    & mvn -B -f src/backend/pom.xml "-Dstickydesk.build.directory=$build" clean verify
    if ($LASTEXITCODE -ne 0) { throw 'Build Maven gagal. Periksa output Maven.' }

    $resources = Join-Path $build 'desktop-resources'
    $jar = Join-Path $build 'stickydesk-backend-0.1.0-SNAPSHOT.jar'
    & (Join-Path $PSScriptRoot 'prepare-windows-runtime.ps1') -BackendJar $jar -OutputDirectory $resources
    $env:STICKYDESK_DESKTOP_RESOURCES = '../../target/' + (Split-Path $build -Leaf) + '/desktop-resources'

    Push-Location (Join-Path $root 'src/frontend')
    try {
        & npm.cmd run package:win
        if ($LASTEXITCODE -ne 0) { throw 'Packaging Windows gagal.' }
    } finally {
        Pop-Location
    }
} finally {
    $env:STICKYDESK_DESKTOP_RESOURCES = $previousResources
    Pop-Location
}
