import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export type Theme = 'light' | 'dark';

// Get initial theme from localStorage or system preference
function getInitialTheme(): Theme {
	if (browser) {
		const stored = localStorage.getItem('theme');
		if (stored === 'light' || stored === 'dark') {
			return stored;
		}
		// Check system preference
		if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
			return 'dark';
		}
	}
	return 'light'; // Default to light theme
}

// Create the theme store
export const theme = writable<Theme>(getInitialTheme());

// Subscribe to theme changes and update DOM
if (browser) {
	theme.subscribe((value) => {
		localStorage.setItem('theme', value);
		
		// Update the HTML class
		if (value === 'dark') {
			document.documentElement.classList.add('dark');
		} else {
			document.documentElement.classList.remove('dark');
		}
	});
}

// Toggle theme function
export function toggleTheme() {
	theme.update(current => current === 'light' ? 'dark' : 'light');
}

// Set specific theme
export function setTheme(newTheme: Theme) {
	theme.set(newTheme);
}
