"use client"

import { Button } from "@/components/ui/button"

interface HeroProps {
  title: string
  subtitle?: string
  ctaText?: string
  ctaHref?: string
  backgroundImage?: string
}

export function Hero({
  title,
  subtitle,
  ctaText = "시작하기",
  ctaHref = "#contact",
  backgroundImage,
}: HeroProps) {
  const scrollToContact = () => {
    const element = document.querySelector(ctaHref)
    if (element) {
      element.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <section
      className="relative flex min-h-[70vh] items-center justify-center px-4 py-20"
      style={{
        backgroundImage: backgroundImage ? `url(${backgroundImage})` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {backgroundImage && (
        <div className="absolute inset-0 bg-black/50" />
      )}

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        <h1
          className={`mb-6 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl ${
            backgroundImage ? "text-white" : "text-foreground"
          }`}
        >
          {title}
        </h1>

        {subtitle && (
          <p
            className={`mb-8 text-lg sm:text-xl ${
              backgroundImage ? "text-white/90" : "text-muted-foreground"
            }`}
          >
            {subtitle}
          </p>
        )}

        <Button
          size="lg"
          onClick={scrollToContact}
          className="text-lg px-8 py-6"
        >
          {ctaText}
        </Button>
      </div>
    </section>
  )
}
