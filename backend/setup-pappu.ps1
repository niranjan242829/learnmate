param([string]$BootstrapPython = "python")
$ErrorActionPreference = "Stop"
$runtime = Join-Path $PSScriptRoot ".pappu-runtime"
$env:UV_PYTHON_INSTALL_DIR = Join-Path $runtime "python"
$env:UV_CACHE_DIR = Join-Path $runtime "cache"
& $BootstrapPython -m pip install --disable-pip-version-check --target (Join-Path $runtime "bootstrap") uv==0.9.18
if ($LASTEXITCODE) { throw "Could not install the private bootstrap." }
$uv = (Get-ChildItem (Join-Path $runtime "bootstrap") -Recurse -Filter uv.exe | Select-Object -First 1).FullName
$venv = Join-Path $runtime "venv"
$python = Join-Path $venv "Scripts/python.exe"
if (!(Test-Path $python)) {
    & $uv venv $venv --python 3.12.12 --managed-python
    if ($LASTEXITCODE) { throw "Could not create the private Python runtime." }
}
& $uv pip sync --python $python (Join-Path $PSScriptRoot "pappu-requirements.lock")
if ($LASTEXITCODE) { throw "Could not install the voice dependencies." }
$models = New-Item -ItemType Directory -Force (Join-Path $runtime "models")
$hashes = @{
    "kokoro-v1.0.onnx" = "7D5DF8ECF7D4B1878015A32686053FD0EEBE2BC377234608764CC0EF3636A6C5"
    "voices-v1.0.bin" = "BCA610B8308E8D99F32E6FE4197E7EC01679264EFED0CAC9140FE9C29F1FBF7D"
}
foreach ($name in $hashes.Keys) {
    $path = Join-Path $models $name
    if ((Test-Path $path) -and (Get-FileHash $path).Hash -eq $hashes[$name]) { continue }
    $partial = "$path.partial"
    curl.exe --fail --silent --show-error --location --retry 2 --output $partial "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$name"
    if ($LASTEXITCODE -or (Get-FileHash $partial).Hash -ne $hashes[$name]) { throw "Model verification failed for $name." }
    Move-Item -Force -LiteralPath $partial -Destination $path
}
