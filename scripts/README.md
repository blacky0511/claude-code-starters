# 스크립트 사용 가이드

## Windows 알림 설정

### 1. 알림 스크립트 (`notify.ps1`)

명령어 실행 후 Windows Toast 알림을 받을 수 있습니다.

**사용법:**
```powershell
.\scripts\notify.ps1 "제목" "내용" "success"
```

**타입 옵션:**
- `success` - 성공 알림 (초록색)
- `error` - 오류 알림 (빨간색)
- `info` - 정보 알림 (파란색)
- `warning` - 경고 알림 (노란색)

**예시:**
```powershell
.\scripts\notify.ps1 "빌드 완료" "Next.js 빌드가 성공적으로 완료되었습니다" "success"
```

### 2. 명령어 래퍼 (`run-with-notify.ps1`)

명령어를 실행하고 자동으로 알림을 보냅니다.

**사용법:**
```powershell
.\scripts\run-with-notify.ps1 "npm run build" "빌드 완료!" "빌드 실패"
```

**예시:**
```powershell
# npm 빌드 후 알림
.\scripts\run-with-notify.ps1 "npm run build" "빌드 완료" "빌드 실패"

# Prisma 마이그레이션 후 알림
.\scripts\run-with-notify.ps1 "npm run db:push" "데이터베이스 업데이트 완료" "데이터베이스 업데이트 실패"
```

### 3. PowerShell 프로필에 함수 추가 (선택사항)

매번 스크립트 경로를 입력하지 않고 간편하게 사용하려면 PowerShell 프로필에 함수를 추가하세요.

**프로필 경로 확인:**
```powershell
$PROFILE
```

**프로필에 추가할 내용:**
```powershell
# 알림 함수
function Notify-Command {
    param(
        [string]$Command,
        [string]$SuccessMessage = "명령어 실행 완료",
        [string]$ErrorMessage = "명령어 실행 실패"
    )
    $scriptPath = Join-Path $PSScriptRoot "scripts\run-with-notify.ps1"
    & $scriptPath -Command $Command -SuccessMessage $SuccessMessage -ErrorMessage $ErrorMessage
}

# 별칭 설정
Set-Alias -Name notify -Value Notify-Command
```

**사용 예시:**
```powershell
notify "npm run build" "빌드 완료" "빌드 실패"
```

### 4. Cursor에서 자동 알림 받기

현재 Cursor는 명령어 실행 후 자동으로 알림을 보내는 기능을 직접 지원하지 않습니다. 하지만 다음 방법을 사용할 수 있습니다:

1. **수동으로 스크립트 사용**: 명령어 실행 후 수동으로 알림 스크립트 실행
2. **PowerShell 프로필 활용**: 자주 사용하는 명령어에 대해 함수를 만들어 사용
3. **package.json 스크립트 확장**: npm 스크립트에 알림을 추가

**package.json 예시:**
```json
{
  "scripts": {
    "build:notify": "npm run build && powershell -File scripts/notify.ps1 \"빌드 완료\" \"Next.js 빌드가 완료되었습니다\" \"success\""
  }
}
```

## 문제 해결

### 알림이 표시되지 않는 경우

1. **Windows 알림 설정 확인**
   - 설정 > 시스템 > 알림 및 작업
   - "앱 및 기타 보낸 사람의 알림 받기" 활성화

2. **PowerShell 실행 정책 확인**
   ```powershell
   Get-ExecutionPolicy
   ```
   - 제한적인 경우: `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`

3. **대체 방법 사용**
   - 스크립트가 실패하면 자동으로 MessageBox로 대체 알림을 표시합니다.
