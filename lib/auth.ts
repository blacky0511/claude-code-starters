import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import Google from "next-auth/providers/google"
import GitHub from "next-auth/providers/github"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { db } from "./db"
import type { Role } from "@prisma/client"

/**
 * NextAuth.js v5 설정
 * 소셜 로그인 + 이메일/비밀번호 인증 지원
 */

// 세션에 포함할 사용자 정보 확장
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      // 현재 선택된 조직 정보 (선택적)
      organizationId?: string
      organizationRole?: Role
    }
  }

  interface User {
    id: string
    email: string
    name?: string | null
    image?: string | null
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(db),
  session: {
    strategy: "jwt", // JWT 세션 사용 (Credentials provider 호환)
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    // Google OAuth
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      allowDangerousEmailAccountLinking: true, // 같은 이메일로 다른 provider 연결 허용
    }),

    // GitHub OAuth
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      allowDangerousEmailAccountLinking: true,
    }),

    // 이메일/비밀번호 인증
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "이메일", type: "email" },
        password: { label: "비밀번호", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const email = credentials.email as string
        const password = credentials.password as string

        const user = await db.user.findUnique({
          where: { email },
        })

        if (!user || !user.password) {
          // 소셜 로그인 사용자거나 존재하지 않는 사용자
          return null
        }

        const isValidPassword = await bcrypt.compare(password, user.password)
        if (!isValidPassword) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        }
      },
    }),
  ],
  callbacks: {
    // JWT 토큰에 사용자 ID 추가
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
      }
      return token
    },

    // 세션에 사용자 정보 추가
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
      }
      return session
    },

    // 로그인 허용 여부 결정
    async signIn({ user, account }) {
      // 필요시 특정 조건에서 로그인 차단 가능
      // 예: 이메일 인증 필수, 특정 도메인만 허용 등
      return true
    },
  },
  events: {
    // 새 사용자 생성 시 이벤트
    async createUser({ user }) {
      console.log(`새 사용자 생성: ${user.email}`)
      // 필요시 기본 조직 생성, 웰컴 이메일 발송 등
    },
  },
})

/**
 * 비밀번호 해시 생성
 * 회원가입 시 사용
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

/**
 * 비밀번호 검증
 */
export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}
