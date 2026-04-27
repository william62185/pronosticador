"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LEAGUE_NAMES, LEAGUE_FLAGS } from "@/types"
import type { LeagueCode } from "@/types"

const LEAGUES: LeagueCode[] = ["PL", "PD", "SA", "BL1", "FL1"]

export function LeagueFilter() {
  const router = useRouter()
  const params = useSearchParams()
  const active = params.get("liga") ?? "ALL"

  function onChange(value: string) {
    const url = value === "ALL" ? "/" : `/?liga=${value}`
    router.push(url)
  }

  return (
    <Tabs value={active} onValueChange={onChange}>
      <TabsList className="flex flex-wrap h-auto gap-1">
        <TabsTrigger value="ALL">Todas</TabsTrigger>
        {LEAGUES.map((code) => (
          <TabsTrigger key={code} value={code}>
            {LEAGUE_FLAGS[code]} {LEAGUE_NAMES[code]}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
