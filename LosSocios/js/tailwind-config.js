tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        pixel: ['"Press Start 2P"', 'cursive'],
                        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
                    },
                    colors: {
                        onyx: {
                            900: '#000000',
                            850: '#02060f',
                            800: '#040b18',
                            700: '#071326',
                            600: '#0b1c36',
                            500: '#0a84ff', /* Amatista Neon */
                            400: '#19d3ff',
                            300: '#8eeaff',
                        },
                        mc: {
                            emerald: '#10b981',
                            diamond: '#06b6d4',
                            gold: '#f59e0b',
                            redstone: '#ef4444',
                            amethyst: '#0a6cff',
                            copper: '#c2703d',
                            netherite: '#4a4348',
                        }
                    },
                    boxShadow: {
                        'neon-purple': '0 0 25px rgba(10, 132, 255, 0.45)',
                        'neon-emerald': '0 0 25px rgba(16, 185, 129, 0.45)',
                        'neon-diamond': '0 0 25px rgba(6, 182, 212, 0.45)',
                        'neon-gold': '0 0 25px rgba(245, 158, 11, 0.4)',
                    }
                }
            }
        }
