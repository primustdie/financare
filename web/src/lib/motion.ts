import gsap from 'gsap';
import type { Action } from 'svelte/action';

export const reducedMotion = () =>
	typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const enter = (node: Element) => {
	if (reducedMotion()) return;
	gsap.fromTo(
		node,
		{ opacity: 0, y: 14 },
		{ opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', clearProps: 'opacity,transform' }
	);
};

export const enterOnMount: Action<HTMLElement> = (node) => {
	enter(node);
};

export const stagger: Action<HTMLElement> = (node) => {
	if (reducedMotion()) return;
	const items = Array.from(node.children).slice(0, 14);
	gsap.fromTo(
		items,
		{ opacity: 0, y: 12 },
		{
			opacity: 1,
			y: 0,
			duration: 0.35,
			ease: 'power2.out',
			stagger: 0.045,
			clearProps: 'opacity,transform'
		}
	);
};

const PRESSABLE = "button:not(:disabled), [role='switch'], nav a, a[data-slot='button']";

export const pressFeedback = () => {
	let pressed: Element | null = null;

	const release = () => {
		if (!pressed) return;
		gsap.to(pressed, {
			scale: 1,
			duration: 0.35,
			ease: 'back.out(3)',
			clearProps: 'scale',
			overwrite: 'auto'
		});
		pressed = null;
	};

	const press = (event: PointerEvent) => {
		if (reducedMotion() || !(event.target instanceof Element)) return;
		const target = event.target.closest(PRESSABLE);
		if (!target) return;
		release();
		pressed = target;
		gsap.to(target, { scale: 0.95, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
	};

	document.addEventListener('pointerdown', press);
	window.addEventListener('pointerup', release);
	window.addEventListener('pointercancel', release);

	return () => {
		document.removeEventListener('pointerdown', press);
		window.removeEventListener('pointerup', release);
		window.removeEventListener('pointercancel', release);
	};
};

export const slide = (node: Element, x: number, animate: boolean) => {
	if (!animate || reducedMotion()) {
		gsap.set(node, { x });
		return;
	}
	gsap.to(node, { x, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
};
