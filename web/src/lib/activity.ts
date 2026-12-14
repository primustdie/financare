import type { ActivityDay } from '#lib/api/reports.js';

export const WEEKS = 53;

export type ActivityCell = { key: string; count: number; level: number } | null;

const DAY_MS = 86_400_000;

const toDate = (key: string) => new Date(`${key}T00:00:00Z`);

const toKey = (date: Date) => date.toISOString().slice(0, 10);

export const startKeyOf = (today: string) => {
	const date = toDate(today);
	return toKey(new Date(date.getTime() - (date.getUTCDay() + (WEEKS - 1) * 7) * DAY_MS));
};

export const levelOf = (count: number) => {
	if (count <= 0) return 0;
	if (count === 1) return 1;
	if (count === 2) return 2;
	if (count <= 4) return 3;
	return 4;
};

export const buildGrid = ({ today, days }: { today: string; days: ActivityDay[] }) => {
	const counts = new Map(days.map((day) => [day.date, day.count]));
	const start = toDate(startKeyOf(today)).getTime();
	const cells: ActivityCell[] = [];
	const months: { week: number; label: string }[] = [];
	let total = 0;
	let activeDays = 0;
	let lastMonth = -1;

	for (let week = 0; week < WEEKS; week++) {
		for (let dow = 0; dow < 7; dow++) {
			const date = new Date(start + (week * 7 + dow) * DAY_MS);
			const key = toKey(date);
			if (key > today) {
				cells.push(null);
				continue;
			}
			const count = counts.get(key) ?? 0;
			total += count;
			if (count > 0) activeDays++;
			cells.push({ key, count, level: levelOf(count) });
			if (dow === 0 && date.getUTCMonth() !== lastMonth) {
				lastMonth = date.getUTCMonth();
				months.push({
					week,
					label: new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }).format(date)
				});
			}
		}
	}

	return { cells, months, total, activeDays };
};
