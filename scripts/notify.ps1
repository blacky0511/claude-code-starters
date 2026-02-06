# Windows Toast 알림 스크립트
# 사용법: .\scripts\notify.ps1 "제목" "내용" "success|error|info"

param(
    [Parameter(Mandatory=$true)]
    [string]$Title,
    
    [Parameter(Mandatory=$true)]
    [string]$Message,
    
    [Parameter(Mandatory=$false)]
    [ValidateSet("success", "error", "info", "warning")]
    [string]$Type = "info"
)

# Windows 10/11 Toast 알림 전송
function Send-ToastNotification {
    param(
        [string]$Title,
        [string]$Message,
        [string]$Type
    )
    
    try {
        # Windows.UI.Notifications 네임스페이스 로드
        Add-Type -AssemblyName System.Windows.Forms
        [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
        [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
        
        # Toast 알림 XML 템플릿
        $template = @"
<toast>
    <visual>
        <binding template="ToastGeneric">
            <text>{0}</text>
            <text>{1}</text>
        </binding>
    </visual>
    <audio src="ms-winsoundevent:Notification.Default" />
</toast>
"@ -f $Title, $Message
        
        # XML 로드
        $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
        $xml.LoadXml($template)
        
        # Toast 알림 생성 및 표시
        $toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
        $toast.ExpirationTime = [DateTimeOffset]::Now.AddMinutes(5)
        
        $notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier("Cursor Terminal")
        $notifier.Show($toast)
        
        return $true
    } catch {
        return $false
    }
}

# 실행
$toastSuccess = Send-ToastNotification -Title $Title -Message $Message -Type $Type

if (-not $toastSuccess) {
    # 대체 방법: Windows Forms 알림
    try {
        Add-Type -AssemblyName System.Windows.Forms
        Add-Type -AssemblyName System.Drawing
        
        $iconType = switch ($Type) {
            "success" { [System.Windows.Forms.MessageBoxIcon]::Information }
            "error" { [System.Windows.Forms.MessageBoxIcon]::Error }
            "warning" { [System.Windows.Forms.MessageBoxIcon]::Warning }
            default { [System.Windows.Forms.MessageBoxIcon]::Information }
        }
        
        [System.Windows.Forms.MessageBox]::Show($Message, $Title, [System.Windows.Forms.MessageBoxButtons]::OK, $iconType)
    } catch {
        # 최후의 수단: 콘솔 출력
        Write-Host "`n=== $Title ===" -ForegroundColor $(switch ($Type) {
            "success" { "Green" }
            "error" { "Red" }
            "warning" { "Yellow" }
            default { "Cyan" }
        })
        Write-Host $Message -ForegroundColor White
        Write-Host "`n" -NoNewline
    }
}
