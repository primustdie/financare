import { resolve } from '$app/paths';
import { Activity, Calendar, Home, Profile, TransactionIcon } from '@hugeicons/core-free-icons';

export const NAV = [
	{ route: '/(app)', href: resolve('/(app)'), label: 'Homepage', icon: Home },
	{
		route: '/(app)/transactions',
		href: resolve('/(app)/transactions'),
		label: 'Transactions',
		icon: TransactionIcon
	},
	{ route: '/(app)/plans', href: resolve('/(app)/plans'), label: 'Plans', icon: Calendar },
	{ route: '/(app)/reports', href: resolve('/(app)/reports'), label: 'Reports', icon: Activity },
	{ route: '/(app)/profile', href: resolve('/(app)/profile'), label: 'Profile', icon: Profile }
] as const;

export const isActive = (routeId: string | null, route: string) =>
	route === '/(app)' ? routeId === route : !!routeId?.startsWith(route);
