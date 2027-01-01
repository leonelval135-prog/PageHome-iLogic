/* Sintetizador de Efectos de Sonido Retro Web Audio API */
        let audioCtx;
        function initAudio() {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
        }

        function playClickSound() {
            try {
                initAudio();
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(audioCtx.destination);

                osc.type = 'triangle';
                osc.frequency.setValueAtTime(120, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.06);

                gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.06);

                osc.start();
                osc.stop(audioCtx.currentTime + 0.06);
            } catch (e) {}
        }

        function playLevelUpSound() {
            try {
                initAudio();
                const playNote = (freq, time, duration) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, time);
                    gain.gain.setValueAtTime(0.12, time);
                    gain.gain.exponentialRampToValueAtTime(0.01, time + duration);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(time);
                    osc.stop(time + duration);
                };

                const now = audioCtx.currentTime;
                playNote(880, now, 0.15);
                playNote(1760, now + 0.1, 0.35);
            } catch (e) {}
        }

        /* Menú hamburguesa móvil */
        function toggleMobileMenu() {
            const mobileMenu = document.getElementById('mobile-menu');
            const menuIcon = document.getElementById('menu-icon');
            const menuBtn = document.getElementById('menu-btn');
            const isHidden = mobileMenu.classList.contains('hidden');

            if (isHidden) {
                mobileMenu.classList.remove('hidden');
                menuIcon.className = 'fa-solid fa-xmark text-xl sm:text-2xl';
                menuBtn.setAttribute('aria-expanded', 'true');
            } else {
                mobileMenu.classList.add('hidden');
                menuIcon.className = 'fa-solid fa-bars text-xl sm:text-2xl';
                menuBtn.setAttribute('aria-expanded', 'false');
            }
        }

        /* Frases Clásicas de Minecraft Splash Text */
        const splashPool = ["Bedrock Dedicated"];

        window.onload = function() {
            const splashTextElem = document.getElementById('splash-text');
            if (splashTextElem) {
                splashTextElem.innerText = splashPool[Math.floor(Math.random() * splashPool.length)];
            }
            initCanvasParticles();
            initScrollReveal();
            initTiltCards();
        }

        /* Toast de logro (Advancement) reutilizable */
        function showAdvancement(title, iconClass, iconColorClass) {
            const toast = document.getElementById('toast');
            const toastText = document.getElementById('toast-text');
            const toastIcon = document.getElementById('toast-icon');

            toastText.innerText = title;
            toastIcon.className = `fa-solid ${iconClass} text-lg ${iconColorClass}`;

            toast.classList.remove('translate-y-24', 'opacity-0');
            toast.classList.add('translate-y-0', 'opacity-100');

            clearTimeout(window._advToastTimer);
            window._advToastTimer = setTimeout(() => {
                toast.classList.remove('translate-y-0', 'opacity-100');
                toast.classList.add('translate-y-24', 'opacity-0');
            }, 3500);
        }

        /* Datos reales del servidor */
        const SERVER_IP = 'LosSocios.tarohosting.com';
        const SERVER_PORT = '33131';

        /* Utilidad genérica para copiar texto al portapapeles (con fallback) */
        async function copyToClipboard(text) {
            if (navigator.clipboard && window.isSecureContext) {
                try {
                    await navigator.clipboard.writeText(text);
                    return true;
                } catch (e) { /* fallback abajo */ }
            }
            const tempInput = document.createElement('textarea');
            tempInput.value = text;
            tempInput.style.position = 'fixed';
            tempInput.style.opacity = '0';
            document.body.appendChild(tempInput);
            tempInput.select();
            let successful = false;
            try {
                successful = document.execCommand('copy');
            } catch (err) {
                console.error('Error al intentar copiar:', err);
            }
            document.body.removeChild(tempInput);
            return successful;
        }

        function flashButtonFeedback(textEl, iconEl, defaultText) {
            const original = textEl.innerText;
            textEl.innerText = '¡COPIADO!';
            iconEl.className = 'fa-solid fa-check';
            setTimeout(() => {
                textEl.innerText = defaultText;
                iconEl.className = 'fa-solid fa-copy';
            }, 3500);
        }

        /* Copiar dirección IP */
        async function copyServerIP() {
            const successful = await copyToClipboard(SERVER_IP);
            if (successful) {
                playLevelUpSound();
                showAdvancement('IP Copiada con éxito', 'fa-circle-check', 'text-emerald-400');
                const copyBtnText = document.getElementById('copy-text');
                const copyBtnIcon = document.getElementById('copy-icon');
                if (copyBtnText && copyBtnIcon) flashButtonFeedback(copyBtnText, copyBtnIcon, 'COPIAR IP');
            }
        }

        /* Copiar puerto */
        async function copyServerPort() {
            const successful = await copyToClipboard(SERVER_PORT);
            if (successful) {
                playLevelUpSound();
                showAdvancement('Puerto copiado con éxito', 'fa-circle-check', 'text-emerald-400');
                const copyBtnText = document.getElementById('copy-port-text');
                const copyBtnIcon = document.getElementById('copy-port-icon');
                if (copyBtnText && copyBtnIcon) flashButtonFeedback(copyBtnText, copyBtnIcon, 'COPIAR');
            }
        }

        /* Motor de Partículas del Juego (Esferas de Experiencia, Redstone, Diamante, Amatista) */
        function initCanvasParticles() {
            const canvas = document.getElementById('mc-particle-canvas');
            const ctx = canvas.getContext('2d');

            // Respeta la preferencia de movimiento reducido del sistema
            const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (prefersReducedMotion) return;

            let particles = [];
            let running = true;
            const types = ['xp', 'redstone', 'diamond', 'amethyst'];
            // Menos partículas y menos "glow" en pantallas pequeñas: ahorra GPU/batería
            const isSmallScreen = window.innerWidth < 768;
            const shadowBlurScale = isSmallScreen ? 0 : 1; // sin sombras en móvil (caro de renderizar)

            function resize() {
                canvas.width = canvas.parentElement.offsetWidth;
                canvas.height = canvas.parentElement.offsetHeight;
            }
            let resizeTimer;
            window.addEventListener('resize', () => {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(resize, 150);
            });
            resize();

            // Pausa el bucle cuando la pestaña no está visible (ahorra batería/CPU)
            document.addEventListener('visibilitychange', () => {
                running = !document.hidden;
                if (running) requestAnimationFrame(animateParticles);
            });

            // Pausa el bucle cuando el héroe sale de la pantalla al hacer scroll
            let heroVisible = true;
            if ('IntersectionObserver' in window) {
                const heroObserver = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        heroVisible = entry.isIntersecting;
                        if (heroVisible && running) requestAnimationFrame(animateParticles);
                    });
                }, { threshold: 0 });
                heroObserver.observe(canvas);
            }

            class Particle {
                constructor() {
                    this.reset();
                    this.y = Math.random() * canvas.height;
                }
                reset() {
                    this.x = Math.random() * canvas.width;
                    this.y = canvas.height + 20;
                    this.size = Math.random() * 6 + 4;
                    this.speedY = -(Math.random() * 1.3 + 0.4);
                    this.speedX = Math.random() * 0.8 - 0.4;
                    this.rotation = Math.random() * Math.PI;
                    this.rotSpeed = (Math.random() - 0.5) * 0.03;
                    this.type = types[Math.floor(Math.random() * types.length)];
                    this.alpha = Math.random() * 0.4 + 0.3;
                    this.pulseSpeed = Math.random() * 0.04 + 0.02;
                    this.pulseDir = 1;
                }
                update() {
                    this.y += this.speedY;
                    this.x += this.speedX;
                    this.rotation += this.rotSpeed;

                    this.alpha += this.pulseSpeed * this.pulseDir;
                    if (this.alpha >= 0.95 || this.alpha <= 0.25) {
                        this.pulseDir *= -1;
                    }

                    if (this.y < -15 || this.x < -15 || this.x > canvas.width + 15) {
                        this.reset();
                    }
                }
                draw() {
                    ctx.save();
                    ctx.globalAlpha = this.alpha;

                    if (this.type === 'xp') {
                        ctx.shadowColor = '#a3e635';
                        ctx.shadowBlur = 6 * shadowBlurScale;
                        ctx.fillStyle = '#a3e635';
                        ctx.fillRect(this.x, this.y, this.size, this.size);
                        ctx.fillStyle = '#fef08a';
                        ctx.fillRect(this.x + 1, this.y + 1, this.size - 2, this.size - 2);
                    } else if (this.type === 'redstone') {
                        ctx.shadowColor = '#ef4444';
                        ctx.shadowBlur = 10 * shadowBlurScale;
                        ctx.fillStyle = '#dc2626';
                        ctx.fillRect(this.x, this.y, this.size - 1, this.size - 1);
                    } else if (this.type === 'diamond') {
                        ctx.shadowColor = '#06b6d4';
                        ctx.shadowBlur = 8 * shadowBlurScale;
                        ctx.fillStyle = '#22d3ee';
                        ctx.fillRect(this.x, this.y, this.size, this.size);
                    } else {
                        // Cristal de amatista (rombo rotado, coherente con el liquid glass morado)
                        ctx.translate(this.x + this.size / 2, this.y + this.size / 2);
                        ctx.rotate(this.rotation);
                        ctx.shadowColor = '#19d3ff';
                        ctx.shadowBlur = 9 * shadowBlurScale;
                        ctx.fillStyle = '#8eeaff';
                        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
                    }
                    ctx.restore();
                }
            }

            const particleCount = isSmallScreen ? 22 : 48;
            for (let i = 0; i < particleCount; i++) {
                particles.push(new Particle());
            }

            function animateParticles() {
                if (!running || !heroVisible) return;
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                particles.forEach(p => {
                    p.update();
                    p.draw();
                });
                requestAnimationFrame(animateParticles);
            }
            animateParticles();
        }

        /* Revelado de secciones al hacer scroll */
        function initScrollReveal() {
            const els = document.querySelectorAll('.reveal');
            if (!('IntersectionObserver' in window)) {
                els.forEach(el => el.classList.add('reveal-visible'));
                return;
            }
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('reveal-visible');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
            els.forEach(el => observer.observe(el));
        }

        /* Tilt 3D + reflejo de cristal en tarjetas */
        function initTiltCards() {
            const cards = document.querySelectorAll('.tilt-card');
            const isTouch = window.matchMedia('(pointer: coarse)').matches;
            if (isTouch) return;

            cards.forEach(card => {
                card.addEventListener('mousemove', (e) => {
                    const rect = card.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    const cx = rect.width / 2;
                    const cy = rect.height / 2;
                    const rotateX = ((y - cy) / cy) * -6;
                    const rotateY = ((x - cx) / cx) * 6;

                    card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
                    card.style.setProperty('--gx', `${(x / rect.width) * 100}%`);
                    card.style.setProperty('--gy', `${(y / rect.height) * 100}%`);
                });
                card.addEventListener('mouseleave', () => {
                    card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
                });
            });
        }
