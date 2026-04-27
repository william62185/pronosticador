import { PrismaClient } from "@prisma/client"
import type { MatchWithPrediction, CombinationData } from "@/types"

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["error"] : [] })

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

export async function getCachedMatches(date: string): Promise<MatchWithPrediction[]> {
  const matches = await prisma.match.findMany({
    where: {
      matchDate: {
        gte: new Date(`${date}T00:00:00.000Z`),
        lt: new Date(`${date}T23:59:59.999Z`),
      },
    },
    include: { prediction: true },
    orderBy: { matchDate: "asc" },
  })
  return matches as MatchWithPrediction[]
}

export async function saveMatch(match: {
  id: string
  homeTeam: string
  awayTeam: string
  homeTeamId?: number | null
  awayTeamId?: number | null
  league: string
  matchDate: Date
  status: string
  homeScore?: number | null
  awayScore?: number | null
}) {
  return prisma.match.upsert({
    where: { id: match.id },
    update: {
      status: match.status,
      homeScore: match.homeScore,
      awayScore: match.awayScore,
      updatedAt: new Date(),
    },
    create: match,
  })
}

export async function savePrediction(prediction: {
  matchId: string
  homeWinProb: number
  drawProb: number
  awayWinProb: number
  over25Prob: number
  bttsProb: number
  cornersOver95: number
  yellowOver35: number
  oddsHome?: number | null
  oddsDraw?: number | null
  oddsAway?: number | null
  oddsOver25?: number | null
  oddsBttsYes?: number | null
  recommendation: string
  confidence: string
  reasoning: string
}) {
  return prisma.prediction.upsert({
    where: { matchId: prediction.matchId },
    update: prediction,
    create: prediction,
  })
}

export async function getCombinations(date: string) {
  return prisma.combination.findMany({
    where: { date },
    orderBy: { generatedAt: "desc" },
  })
}

export async function saveCombinations(
  combinations: {
    date: string
    picks: string
    estimatedOdds: number
    confidence: string
    reasoning: string
  }[]
) {
  await prisma.combination.deleteMany({ where: { date: combinations[0]?.date } })
  return prisma.combination.createMany({ data: combinations })
}

export async function getApiCache(id: string) {
  const entry = await prisma.apiCache.findUnique({ where: { id } })
  if (!entry) return null
  const ageMinutes = (Date.now() - entry.cachedAt.getTime()) / 60000
  if (ageMinutes > 60) return null
  return JSON.parse(entry.data)
}

export async function setApiCache(id: string, endpoint: string, data: unknown) {
  return prisma.apiCache.upsert({
    where: { id },
    update: { data: JSON.stringify(data), cachedAt: new Date() },
    create: { id, endpoint, data: JSON.stringify(data) },
  })
}

export function isRecent(date: Date, minutes: number): boolean {
  return (Date.now() - new Date(date).getTime()) / 60000 < minutes
}
