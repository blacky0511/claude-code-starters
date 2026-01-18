/**
 * 디스코드 웹훅 유틸리티
 * 리드 알림, 일일 리포트 등에 사용됩니다.
 */

type DiscordEmbedField = {
  name: string
  value: string
  inline?: boolean
}

type DiscordEmbed = {
  title?: string
  description?: string
  color?: number
  fields?: DiscordEmbedField[]
  footer?: { text: string }
  timestamp?: string
}

type DiscordWebhookPayload = {
  content?: string
  username?: string
  avatar_url?: string
  embeds?: DiscordEmbed[]
}

// 색상 프리셋 (10진수)
export const DISCORD_COLORS = {
  PRIMARY: 5793266,   // #5865F2 (디스코드 블루)
  SUCCESS: 5763719,   // #57F287 (녹색)
  WARNING: 16776960,  // #FFFF00 (노랑)
  ERROR: 15548997,    // #ED4245 (빨강)
  INFO: 3447003,      // #3498DB (파랑)
} as const

/**
 * 디스코드 웹훅으로 메시지 전송
 */
export async function sendDiscordWebhook(
  webhookUrl: string,
  payload: DiscordWebhookPayload
): Promise<boolean> {
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      console.error("디스코드 웹훅 실패:", response.status, await response.text())
      return false
    }

    return true
  } catch (error) {
    console.error("디스코드 웹훅 오류:", error)
    return false
  }
}

/**
 * 새 리드 알림 전송
 */
export async function sendLeadNotification(
  webhookUrl: string,
  lead: {
    campaignName: string
    data: Record<string, unknown>
    utmSource?: string | null
    utmMedium?: string | null
    createdAt: Date
  }
): Promise<boolean> {
  const fields: DiscordEmbedField[] = []

  // 폼 데이터 필드 추가
  for (const [key, value] of Object.entries(lead.data)) {
    if (value) {
      fields.push({
        name: key,
        value: String(value),
        inline: true,
      })
    }
  }

  // UTM 정보 추가
  if (lead.utmSource || lead.utmMedium) {
    fields.push({
      name: "유입 채널",
      value: [lead.utmSource, lead.utmMedium].filter(Boolean).join(" / "),
      inline: true,
    })
  }

  const payload: DiscordWebhookPayload = {
    username: "리드 알림봇",
    embeds: [
      {
        title: `🔔 새 리드 접수 - ${lead.campaignName}`,
        color: DISCORD_COLORS.SUCCESS,
        fields,
        footer: { text: "Agency Starter Kit" },
        timestamp: lead.createdAt.toISOString(),
      },
    ],
  }

  return sendDiscordWebhook(webhookUrl, payload)
}

/**
 * 일일 요약 리포트 전송
 */
export async function sendDailySummary(
  webhookUrl: string,
  summary: {
    date: string
    totalLeads: number
    byChannel: Record<string, number>
    byCampaign: Record<string, number>
    conversionRate?: number
  }
): Promise<boolean> {
  const channelStats = Object.entries(summary.byChannel)
    .map(([channel, count]) => `• ${channel}: ${count}건`)
    .join("\n") || "데이터 없음"

  const campaignStats = Object.entries(summary.byCampaign)
    .slice(0, 5) // 상위 5개만
    .map(([campaign, count]) => `• ${campaign}: ${count}건`)
    .join("\n") || "데이터 없음"

  const payload: DiscordWebhookPayload = {
    username: "일일 리포트",
    embeds: [
      {
        title: `📊 일일 리드 리포트 - ${summary.date}`,
        color: DISCORD_COLORS.INFO,
        fields: [
          {
            name: "총 리드 수",
            value: `**${summary.totalLeads}**건`,
            inline: true,
          },
          {
            name: "전환율",
            value: summary.conversionRate
              ? `${(summary.conversionRate * 100).toFixed(1)}%`
              : "-",
            inline: true,
          },
          {
            name: "채널별 현황",
            value: channelStats,
            inline: false,
          },
          {
            name: "캠페인별 현황 (Top 5)",
            value: campaignStats,
            inline: false,
          },
        ],
        footer: { text: "Agency Starter Kit - 일일 자동 리포트" },
        timestamp: new Date().toISOString(),
      },
    ],
  }

  return sendDiscordWebhook(webhookUrl, payload)
}

/**
 * 미처리 리드 리마인더 전송
 */
export async function sendLeadReminder(
  webhookUrl: string,
  leads: Array<{
    id: string
    campaignName: string
    data: Record<string, unknown>
    createdAt: Date
  }>,
  mentions?: string[] // 디스코드 유저 ID 또는 역할
): Promise<boolean> {
  const mentionText = mentions?.map((m) => `<@${m}>`).join(" ") || ""

  const leadList = leads
    .slice(0, 10) // 최대 10개
    .map((lead, i) => {
      const name = (lead.data.name || lead.data.email || "익명") as string
      const minutes = Math.floor(
        (Date.now() - new Date(lead.createdAt).getTime()) / 60000
      )
      return `${i + 1}. **${lead.campaignName}** - ${name} (${minutes}분 전)`
    })
    .join("\n")

  const payload: DiscordWebhookPayload = {
    content: mentionText ? `${mentionText} 미처리 리드가 있습니다!` : undefined,
    username: "리마인더 봇",
    embeds: [
      {
        title: `⏰ 미처리 리드 알림 (${leads.length}건)`,
        description: leadList,
        color: DISCORD_COLORS.WARNING,
        footer: { text: "빠른 응대가 전환율을 높입니다!" },
        timestamp: new Date().toISOString(),
      },
    ],
  }

  return sendDiscordWebhook(webhookUrl, payload)
}
