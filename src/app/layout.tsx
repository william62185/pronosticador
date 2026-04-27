import type { Metadata } from "next"
import { Suspense } from "react"
import "./globals.css"
import { RefreshButton } from "@/components/dashboard/RefreshButton"

export const metadata: Metadata = {
  title: "Football Predictor",
  description: "Pronósticos de fútbol con IA para las 5 grandes ligas europeas",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const today = new Date().toLocaleDateString("es-ES", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  return (
    <html lang="es">
      <body className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <div>
              <h1 className="font-bold text-lg leading-none">Football Predictor</h1>
              <p className="text-xs text-muted-foreground capitalize">{today}</p>
            </div>
            <Suspense>
              <RefreshButton />
            </Suspense>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 py-6">
          {children}
        </main>

        <footer className="border-t mt-12">
          <div className="max-w-7xl mx-auto px-4 py-4 text-center text-xs text-muted-foreground">
            Solo para entretenimiento. Apuesta con responsabilidad. 18+
          </div>
        </footer>
      </body>
    </html>
  )
}
