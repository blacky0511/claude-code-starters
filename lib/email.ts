import { Resend } from "resend"

/**
 * Resend 이메일 유틸리티
 * 자동 회신, 알림 등에 사용됩니다.
 */

let resend: Resend | null = null

function getResend(): Resend | null {
  if (resend) return resend

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.warn("⚠️ RESEND_API_KEY가 설정되지 않았습니다. 이메일 기능이 비활성화됩니다.")
    return null
  }

  resend = new Resend(apiKey)
  return resend
}

type SendEmailParams = {
  to: string | string[]
  subject: string
  html: string
  text?: string
  from?: string
  replyTo?: string
}

type SendEmailResult = {
  success: boolean
  id?: string
  error?: string
}

/**
 * 이메일 전송
 */
export async function sendEmail(params: SendEmailParams): Promise<SendEmailResult> {
  const client = getResend()
  if (!client) {
    return { success: false, error: "이메일 클라이언트가 설정되지 않았습니다." }
  }

  const fromEmail = params.from || process.env.RESEND_FROM_EMAIL || "noreply@example.com"

  try {
    const { data, error } = await client.emails.send({
      from: fromEmail,
      to: Array.isArray(params.to) ? params.to : [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
      replyTo: params.replyTo,
    })

    if (error) {
      console.error("이메일 전송 실패:", error)
      return { success: false, error: error.message }
    }

    return { success: true, id: data?.id }
  } catch (error) {
    console.error("이메일 전송 오류:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "알 수 없는 오류",
    }
  }
}

/**
 * 리드 자동 회신 이메일
 */
export async function sendLeadAutoReply(
  to: string,
  lead: {
    name?: string
    campaignName: string
  }
): Promise<SendEmailResult> {
  const name = lead.name || "고객"

  const html = `
    <div style="font-family: 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">문의해 주셔서 감사합니다!</h2>

      <p style="color: #555; line-height: 1.6;">
        안녕하세요, ${name}님!<br><br>
        ${lead.campaignName}에 관심 가져주셔서 감사합니다.<br>
        접수하신 내용은 담당자가 확인 후 <strong>영업일 기준 24시간 이내</strong>에 연락드릴 예정입니다.
      </p>

      <p style="color: #555; line-height: 1.6;">
        추가 문의사항이 있으시면 이 이메일에 답장해 주세요.
      </p>

      <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">

      <p style="color: #999; font-size: 12px;">
        본 메일은 자동 발송되었습니다.
      </p>
    </div>
  `

  return sendEmail({
    to,
    subject: `[${lead.campaignName}] 문의 접수가 완료되었습니다`,
    html,
    text: `안녕하세요, ${name}님! ${lead.campaignName}에 관심 가져주셔서 감사합니다. 담당자가 확인 후 영업일 기준 24시간 이내에 연락드릴 예정입니다.`,
  })
}

/**
 * 내부 담당자 알림 이메일
 */
export async function sendInternalNotification(
  to: string | string[],
  notification: {
    title: string
    body: string
    actionUrl?: string
  }
): Promise<SendEmailResult> {
  const html = `
    <div style="font-family: 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">${notification.title}</h2>

      <div style="color: #555; line-height: 1.6; white-space: pre-wrap;">
        ${notification.body}
      </div>

      ${
        notification.actionUrl
          ? `
        <div style="margin-top: 20px;">
          <a href="${notification.actionUrl}"
             style="display: inline-block; padding: 12px 24px; background: #5865F2; color: white; text-decoration: none; border-radius: 6px;">
            자세히 보기
          </a>
        </div>
      `
          : ""
      }

      <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">

      <p style="color: #999; font-size: 12px;">
        Agency Starter Kit - 내부 알림
      </p>
    </div>
  `

  return sendEmail({
    to,
    subject: notification.title,
    html,
  })
}

/**
 * 일일 리포트 이메일
 */
export async function sendDailyReportEmail(
  to: string | string[],
  report: {
    date: string
    totalLeads: number
    newLeads: number
    convertedLeads: number
    topCampaigns: Array<{ name: string; leads: number }>
    dashboardUrl: string
  }
): Promise<SendEmailResult> {
  const campaignList = report.topCampaigns
    .map((c) => `<li>${c.name}: ${c.leads}건</li>`)
    .join("")

  const html = `
    <div style="font-family: 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">📊 일일 리드 리포트 - ${report.date}</h2>

      <div style="display: flex; gap: 20px; margin: 20px 0;">
        <div style="flex: 1; padding: 20px; background: #f8f9fa; border-radius: 8px; text-align: center;">
          <div style="font-size: 28px; font-weight: bold; color: #333;">${report.totalLeads}</div>
          <div style="color: #666; font-size: 14px;">총 리드</div>
        </div>
        <div style="flex: 1; padding: 20px; background: #f8f9fa; border-radius: 8px; text-align: center;">
          <div style="font-size: 28px; font-weight: bold; color: #5865F2;">${report.newLeads}</div>
          <div style="color: #666; font-size: 14px;">신규 리드</div>
        </div>
        <div style="flex: 1; padding: 20px; background: #f8f9fa; border-radius: 8px; text-align: center;">
          <div style="font-size: 28px; font-weight: bold; color: #57F287;">${report.convertedLeads}</div>
          <div style="color: #666; font-size: 14px;">전환</div>
        </div>
      </div>

      <h3 style="color: #333; margin-top: 30px;">상위 캠페인</h3>
      <ul style="color: #555; line-height: 1.8;">
        ${campaignList}
      </ul>

      <div style="margin-top: 30px;">
        <a href="${report.dashboardUrl}"
           style="display: inline-block; padding: 12px 24px; background: #5865F2; color: white; text-decoration: none; border-radius: 6px;">
          대시보드 바로가기
        </a>
      </div>
    </div>
  `

  return sendEmail({
    to,
    subject: `[일일 리포트] ${report.date} - 총 ${report.totalLeads}건 리드`,
    html,
  })
}
