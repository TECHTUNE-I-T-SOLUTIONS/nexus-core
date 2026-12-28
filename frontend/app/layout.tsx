import type { Metadata } from "next"
import { Manrope, Libre_Baskerville } from "next/font/google"
import "./globals.css"
import { Toaster } from "react-hot-toast"

const manrope = Manrope({ subsets: ["latin"], variable: "--font-ui", display: "swap" })
const display = Libre_Baskerville({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-heading", display: "swap" })

export const metadata: Metadata = {
  title: "NEXUS CORE | Operations",
  description: "Operational dashboard for NEXUS CORE job processing.",
  icons: { icon: "/logo.png" }
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`dark ${manrope.variable} ${display.variable}`}>
      <body>
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  )
}
