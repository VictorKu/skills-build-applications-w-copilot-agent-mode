import { CapabilityCard } from './CapabilityCard.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  return (
    <CapabilityCard<Entry>
      title="Leaderboard"
      description="Compare team point totals."
      path="/api/leaderboard"
      dataKey="leaderboard"
      emptyText="No leaderboard scores available"
      renderItem={(entry) => `Rank ${entry.rank}: ${entry.teamName} - ${entry.totalPoints} points`}
    />
  );
}
