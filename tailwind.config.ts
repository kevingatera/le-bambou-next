import { type Config } from "tailwindcss";
import { fontFamily } from "tailwindcss/defaultTheme";
import plugin from "tailwindcss/plugin";

export default {
	content: ["./src/**/*.tsx"],
	theme: {
		extend: {
			fontFamily: {
				sans: ["Varela Round", ...fontFamily.sans],
			},
			colors: {
				button: '#566c6a',
			},
			animation: {
				'bounce-slow': 'bounce 3s infinite',
				'bounce-subtle': 'bounce-subtle 2.5s infinite',
				'strand-light': 'strand-light 0.9s ease-out both',
			},
			keyframes: {
				'strand-light': {
					'0%': { opacity: '0.1' },
					'100%': { opacity: '1' },
				},
				'bounce-subtle': {
					'0%, 100%': {
						transform: 'translateY(0)',
						animationTimingFunction: 'cubic-bezier(0.8,0,1,1)',
					},
					'50%': {
						transform: 'translateY(-10px)',
						animationTimingFunction: 'cubic-bezier(0,0,0.2,1)',
					},
				},
			}
		}
	},
	plugins: [
		// Seasonal elements: `hidden christmas:block`. See src/app/_utils/season.ts.
		plugin((api) => {
			api.addVariant('christmas', 'html[data-season="christmas"] &');
		}),
	],
} satisfies Config;
