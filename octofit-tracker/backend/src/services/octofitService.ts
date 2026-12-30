import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError('Activity input is required', 400);
  const data = input as Record<string, unknown>;
  if (!isObjectId(data.userId) || !isObjectId(data.teamId)) throw httpError('A valid userId and teamId are required', 400);
  if (typeof data.type !== 'string' || !data.type.trim()) throw httpError('Activity type is required', 400);
  if (typeof data.minutes !== 'number' || !Number.isFinite(data.minutes) || data.minutes < 1) {
    throw httpError('Minutes must be a positive number', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(data.userId),
    Team.findById(data.teamId),
  ]);
  if (!user) throw httpError('User not found', 404);
  if (!team) throw httpError('Team not found', 404);

  return Activity.create({
    user: user._id,
    team: team._id,
    type: data.type.trim(),
    minutes: data.minutes,
    points: data.minutes,
    occurredAt: data.occurredAt instanceof Date ? data.occurredAt : new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError('Team input is required', 400);
  const data = input as Record<string, unknown>;
  if (typeof data.name !== 'string' || !data.name.trim()) throw httpError('Team name is required', 400);
  if (typeof data.mascot !== 'string' || !data.mascot.trim()) throw httpError('Team mascot is required', 400);

  const memberIds = data.members === undefined ? [] : data.members;
  if (!Array.isArray(memberIds) || memberIds.some((member) => !isObjectId(member))) {
    throw httpError('Team members must contain valid user IDs', 400);
  }
  const members = await User.find({ _id: { $in: memberIds } }).select('_id');
  if (members.length !== memberIds.length) throw httpError('One or more team members were not found', 404);

  const team = await Team.create({ name: data.name.trim(), mascot: data.mascot.trim(), members: members.map((member) => member._id) });
  await User.updateMany({ _id: { $in: members.map((member) => member._id) } }, { $set: { team: team._id } });
  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $sort: { totalPoints: -1, _id: 1 } },
  ]);
  const teamIds = totals.map((entry) => entry._id);
  const teams = await Team.find({ _id: { $in: teamIds } }).lean();
  const names = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals.map((entry, index) => ({
    teamName: names.get(entry._id.toString()) ?? 'Unknown team',
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || !userEmail.trim()) throw httpError('A valid user email is required', 400);
  const user = await User.findOne({ email: userEmail.trim().toLowerCase().replace(/%40/g, '@') });
  if (!user) throw httpError('User not found', 404);

  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).lean();
  const activityTypes = recentActivities.map((activity) => activity.type.toLowerCase());
  let focus = user.fitnessGoal;
  if (!activityTypes.length) {
    focus = user.fitnessGoal;
  } else if (activityTypes.some((type) => type.includes('strength'))) {
    focus = 'strength';
  } else if (activityTypes.some((type) => type.includes('run') || type.includes('cycle'))) {
    focus = 'endurance';
  } else if (activityTypes.some((type) => type.includes('walk') || type.includes('mobility'))) {
    focus = 'mobility';
  }

  const workout = await Workout.findOne({ focus }).lean();
  if (!workout) return [];
  return [{
    ...workout,
    reason: `Based on your ${activityTypes.join(' and ') || focus} activity pattern`,
  }];
}

export { User };
