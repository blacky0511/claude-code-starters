# 명령어 실행 후 알림을 보내는 래퍼 스크립트
# 사용법: .\scripts\run-with-notify.ps1 "명령어" "성공 메시지" "실패 메시지"

param(
    [Parameter(Mandatory=$true)]
    [string]$Command,
    
    [Parameter(Mandatory=$false)]
    [string]$SuccessMessage = "명령어 실행 완료",
    
    [Parameter(Mandatory=$false)]
    [string]$ErrorMessage = "명령어 실행 실패"
)

# 현재 디렉토리 저장
$originalLocation = Get-Location

try {
    # 명령어 실행
    Write-Host "명령어 실행 중: $Command" -ForegroundColor Cyan
    Invoke-Expression $Command
    
    $exitCode = $LASTEXITCODE
    if ($exitCode -eq 0 -or $exitCode -eq $null) {
        # 성공 알림
        $notifyScript = Join-Path $PSScriptRoot "notify.ps1"
        & $notifyScript -Title "✅ 명령어 완료" -Message $SuccessMessage -Type "success"
    } else {
        # 실패 알림
        $notifyScript = Join-Path $PSScriptRoot "notify.ps1"
        & $notifyScript -Title "❌ 명령어 실패" -Message "$ErrorMessage (종료 코드: $exitCode)" -Type "error"
    }
} catch {
    # 예외 발생 시 알림
    $notifyScript = Join-Path $PSScriptRoot "notify.ps1"
    & $notifyScript -Title "❌ 오류 발생" -Message "$ErrorMessage`: $_" -Type "error"
    throw
} finally {
    # 원래 디렉토리로 복귀
    Set-Location $originalLocation
}
