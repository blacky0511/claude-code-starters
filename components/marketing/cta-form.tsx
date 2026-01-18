"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { baseLeadFormSchema } from "@/schemas"

type FormData = z.infer<typeof baseLeadFormSchema>

interface CtaFormProps {
  campaignSlug: string
  title?: string
  description?: string
  submitText?: string
  successMessage?: string
  privacyText?: string
  showEmail?: boolean
  showMessage?: boolean
}

export function CtaForm({
  campaignSlug,
  title = "무료 상담 신청",
  description = "전문 상담사가 빠르게 연락드립니다.",
  submitText = "상담 신청하기",
  successMessage = "신청이 완료되었습니다. 곧 연락드리겠습니다!",
  privacyText = "개인정보 수집 및 이용에 동의합니다.",
  showEmail = true,
  showMessage = true,
}: CtaFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // UTM 및 추적 데이터 상태
  const [trackingData, setTrackingData] = useState<Record<string, string>>({})

  // 클라이언트에서 UTM 파라미터 추출
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const tracking: Record<string, string> = {}

      // UTM 파라미터
      const utmFields = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]
      utmFields.forEach((field) => {
        const value = params.get(field)
        if (value) tracking[field] = value
      })

      // 클릭 ID
      const clickIdFields = ["gclid", "fbclid", "wbraid", "gbraid"]
      clickIdFields.forEach((field) => {
        const value = params.get(field)
        if (value) tracking[field] = value
      })

      // 세션 및 페이지 정보
      tracking.landing_path = window.location.pathname
      tracking.referer = document.referrer || ""
      tracking.session_id = sessionStorage.getItem("session_id") || crypto.randomUUID()
      sessionStorage.setItem("session_id", tracking.session_id)

      setTrackingData(tracking)
    }
  }, [])

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(baseLeadFormSchema),
  })

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignSlug,
          data,
          ...trackingData,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "제출에 실패했습니다.")
      }

      setIsSuccess(true)
      reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isSuccess) {
    return (
      <Card id="contact" className="mx-auto max-w-md">
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="mb-4 text-4xl">✅</div>
            <p className="text-lg font-medium">{successMessage}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card id="contact" className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* 허니팟 필드 (숨김) */}
          <input
            type="text"
            {...register("website" as never)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
          />

          <div className="space-y-2">
            <Label htmlFor="name">이름 *</Label>
            <Input
              id="name"
              placeholder="홍길동"
              {...register("name")}
              disabled={isSubmitting}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">연락처 *</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="010-1234-5678"
              {...register("phone")}
              disabled={isSubmitting}
            />
            {errors.phone && (
              <p className="text-sm text-red-500">{errors.phone.message}</p>
            )}
          </div>

          {showEmail && (
            <div className="space-y-2">
              <Label htmlFor="email">이메일</Label>
              <Input
                id="email"
                type="email"
                placeholder="example@email.com"
                {...register("email")}
                disabled={isSubmitting}
              />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>
          )}

          {showMessage && (
            <div className="space-y-2">
              <Label htmlFor="message">문의 내용</Label>
              <Textarea
                id="message"
                placeholder="문의하실 내용을 입력해주세요"
                rows={4}
                {...register("message")}
                disabled={isSubmitting}
              />
              {errors.message && (
                <p className="text-sm text-red-500">{errors.message.message}</p>
              )}
            </div>
          )}

          {privacyText && (
            <p className="text-xs text-muted-foreground">{privacyText}</p>
          )}

          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "제출 중..." : submitText}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
