@echo off
setlocal
pushd "%~dp0.." || exit /b 1
powershell.exe -NoProfile -NonInteractive -Command ^
  "$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Drawing;" ^
  "  $names=@([System.Drawing.FontFamily]::Families | ForEach-Object Name);" ^
  "  $local=Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Fonts';" ^
  "  if (Test-Path -LiteralPath $local) {" ^
  "    Add-Type -AssemblyName PresentationCore;" ^
  "    foreach ($family in [Windows.Media.Fonts]::GetFontFamilies($local + '\')) {" ^
  "      $names+=@($family.FamilyNames.Values);" ^
  "    }" ^
  "  };" ^
  "  $fonts=@($names | Where-Object { $_ } | Sort-Object -Unique);" ^
  "  if (!$fonts.Count) { throw 'No fonts found' };" ^
  "  $source=[IO.File]::ReadAllText('dist/GrisiMotion.jsx');" ^
  "  $start=$source.IndexOf('/*WINDOWS_FAMILIES*/'); $end=$source.IndexOf('/*END_FAMILIES*/');" ^
  "  if ($start -lt 0 -or $end -le $start) { throw 'Missing font markers' };" ^
  "  $json=ConvertTo-Json -InputObject $fonts -Compress;" ^
  "  $json=$json.Replace([string][char]8232,'\u2028').Replace([string][char]8233,'\u2029');" ^
  "  $output=$source.Substring(0,$start)+$json+$source.Substring($end+16);" ^
  "  [IO.Directory]::CreateDirectory('dist/windows') | Out-Null;" ^
  "  [IO.File]::WriteAllText('dist/windows/GrisiMotion.jsx',$output,[Text.UTF8Encoding]::new($false));" ^
  "  Write-Output ('Generated dist/windows/GrisiMotion.jsx with '+$fonts.Count+' Windows font families.')"
set "result=%errorlevel%"
popd
exit /b %result%
