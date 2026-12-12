$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $projectRoot ".env"

if (Test-Path $envPath) {
  throw "An .env file already exists. It was left unchanged."
}

$loginId = Read-Host "Administrator login ID"
if ($loginId -notmatch "^[A-Za-z0-9._-]{1,64}$") {
  throw "Use 1-64 letters, numbers, dots, underscores, or hyphens for the login ID."
}

$securePassword = Read-Host "Administrator password (minimum 6 characters; input is hidden)" -AsSecureString
if ($securePassword.Length -lt 6) {
  $securePassword.Dispose()
  throw "The administrator password must contain at least 6 characters."
}

$passwordPointer = [IntPtr]::Zero
$password = $null

try {
  $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
  $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)

  $secretBytes = New-Object byte[] 32
  $randomGenerator = [Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $randomGenerator.GetBytes($secretBytes)
  }
  finally {
    $randomGenerator.Dispose()
  }

  $sessionSecret = [BitConverter]::ToString($secretBytes).Replace("-", "").ToLowerInvariant()
  $lines = @(
    "ADMIN_LOGIN_ID=$(ConvertTo-Json -InputObject $loginId -Compress)"
    "ADMIN_PASSWORD=$(ConvertTo-Json -InputObject $password -Compress)"
    "SESSION_SECRET=$sessionSecret"
    "PORT=3000"
    "HOST=127.0.0.1"
  )

  $utf8WithoutBom = [System.Text.UTF8Encoding]::new($false)
  [System.IO.File]::WriteAllText(
    $envPath,
    ($lines -join [Environment]::NewLine) + [Environment]::NewLine,
    $utf8WithoutBom
  )

  Write-Output "Administrator credentials saved to the local .env file. The password was not displayed."
}
finally {
  if ($passwordPointer -ne [IntPtr]::Zero) {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  }
  $securePassword.Dispose()
  $password = $null
}
