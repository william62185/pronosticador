interface PredictionBarProps {
  homeProb: number
  drawProb: number
  awayProb: number
  homeTeam: string
  awayTeam: string
}

export function PredictionBar({ homeProb, drawProb, awayProb, homeTeam, awayTeam }: PredictionBarProps) {
  const max = Math.max(homeProb, drawProb, awayProb)

  return (
    <div className="space-y-1">
      <div className="flex h-4 rounded overflow-hidden text-[10px] font-bold">
        <div
          className={`flex items-center justify-center transition-all ${homeProb === max ? "bg-green-500 text-white" : "bg-gray-200 text-gray-600"}`}
          style={{ width: `${homeProb}%` }}
        >
          {homeProb >= 20 && `${homeProb}%`}
        </div>
        <div
          className={`flex items-center justify-center transition-all ${drawProb === max ? "bg-green-500 text-white" : "bg-gray-300 text-gray-600"}`}
          style={{ width: `${drawProb}%` }}
        >
          {drawProb >= 15 && `${drawProb}%`}
        </div>
        <div
          className={`flex items-center justify-center transition-all ${awayProb === max ? "bg-green-500 text-white" : "bg-gray-200 text-gray-600"}`}
          style={{ width: `${awayProb}%` }}
        >
          {awayProb >= 20 && `${awayProb}%`}
        </div>
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>{homeTeam}</span>
        <span>Empate</span>
        <span>{awayTeam}</span>
      </div>
    </div>
  )
}
