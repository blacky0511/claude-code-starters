/**
 * 인증 페이지 레이아웃
 * 로그인, 회원가입 등 인증 관련 페이지의 공통 레이아웃
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen">
      {children}
    </div>
  )
}
