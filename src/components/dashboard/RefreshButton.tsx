"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { RefreshCw, CheckCircle } from "lucide-react"

export function RefreshButton() {
  const [loadingRefresh, setLoadingRefresh] = useState(false)
  const [loadingResults, setLoadingResults] = useState(false)
  const router = useRouter()

  async function handleRefresh() {
    setLoadingRefresh(true)
    try {
      await fetch("/api/refresh", { method: "POST" })
      router.refresh()
    } finally {
      setLoadingRefresh(false)
    }
  }

  async function handleResults() {
    setLoadingResults(true)
    try {
      await fetch("/api/results", { method: "POST" })
      router.refresh()
    } finally {
      setLoadingResults(false)
    }
  }

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleResults}
        disabled={loadingResults || loadingRefresh}
      >
        <CheckCircle className={`h-4 w-4 mr-1 ${loadingResults ? "animate-spin" : ""}`} />
        {loadingResults ? "Verificando..." : "Verificar resultados"}
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={handleRefresh}
        disabled={loadingRefresh || loadingResults}
      >
        <RefreshCw className={`h-4 w-4 mr-1 ${loadingRefresh ? "animate-spin" : ""}`} />
        {loadingRefresh ? "Actualizando..." : "Actualizar datos"}
      </Button>
    </div>
  )
}
