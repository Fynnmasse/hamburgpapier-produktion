/* ==========================================================================
   Hamburgpapier · Produktionsseite — Skript für den Erlebniswelt-Block
   Läuft ohne externe Bibliothek und fasst nur Elemente innerhalb von
   #hpp-produktion an. Ausnahme: CMS-Hüllen um den Block, die mit
   „overflow: hidden" das Mitlaufen der FAQ-Überschrift verhindern würden,
   bekommen „overflow: clip" (sieht gleich aus, erlaubt aber position: sticky).
   ========================================================================== */
(function () {
    'use strict';

    var ROOT_ID = 'hpp-produktion';

    var boot = function () {
        var root = document.getElementById(ROOT_ID);
        if (!root || root.getAttribute('data-hpp-init') === '1') { return; }
        root.setAttribute('data-hpp-init', '1');

        var win = window;
        var reduced = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
        var hasIO = 'IntersectionObserver' in win;
        var noop = function () {};

        /* Datensparmodus bzw. langsame Verbindung: weniger Video laden */
        var connection = win.navigator.connection || win.navigator.mozConnection || win.navigator.webkitConnection || {};
        var lowData = connection.saveData === true || /(^|-)(2g|3g)$/.test(connection.effectiveType || '');

        var q = function (selector, context) { return (context || root).querySelector(selector); };
        var qa = function (selector, context) {
            return Array.prototype.slice.call((context || root).querySelectorAll(selector));
        };
        var clamp = function (value, min, max) { return Math.min(max, Math.max(min, value)); };
        var raf = function (callback) { return win.requestAnimationFrame(callback); };
        var safe = function (name, fn) {
            try {
                fn();
            } catch (error) {
                if (win.console && win.console.warn) { win.console.warn('[hpp] ' + name, error); }
            }
        };
        var play = function (video) {
            if (!video) { return; }
            var promise = video.play();
            if (promise && typeof promise.catch === 'function') { promise.catch(noop); }
        };

        root.classList.add('hpp--js');

        /* ------------------------------------------------------------------
           Shop-Rahmen: mitlaufender Header
           ------------------------------------------------------------------ */
        var shopHeader = document.querySelector('header.header-main');
        var topOffset = -1;
        var headerSticky = false;
        var headerChecked = -1000;
        var measureTop = function () {
            var value = 0;
            if (shopHeader) {
                /* Ob der Header mitläuft, höchstens alle 400 ms neu nachsehen */
                var now = win.performance.now();
                if (now - headerChecked > 400) {
                    headerChecked = now;
                    var position = win.getComputedStyle(shopHeader).position;
                    headerSticky = position === 'sticky' || position === 'fixed';
                }
                if (headerSticky) {
                    var rect = shopHeader.getBoundingClientRect();
                    if (rect.top <= 1 && rect.bottom > 0) { value = Math.round(rect.bottom); }
                }
            }
            if (value !== topOffset) {
                topOffset = value;
                root.style.setProperty('--hpp-top', value + 'px');
            }
            return value;
        };
        /* „overflow: hidden" an einer Hülle macht position: sticky wirkungslos.
           „clip" schneidet genauso ab, lässt das Mitlaufen aber zu. */
        safe('sticky', function () {
            if (!(win.CSS && win.CSS.supports && win.CSS.supports('overflow', 'clip'))) { return; }
            var isOpen = function (value) { return value === 'visible' || value === 'clip'; };
            var node = root.parentElement;
            while (node && node !== document.body && node !== document.documentElement) {
                var style = win.getComputedStyle(node);
                if (!isOpen(style.overflowX) || !isOpen(style.overflowY)) { node.style.overflow = 'clip'; }
                node = node.parentElement;
            }
        });

        /* ------------------------------------------------------------------
           Schritt-Karussell (Coverflow)
           Der aktive Schritt steht flach in der Mitte, die Nachbarn sind nach
           hinten gekippt und rücken in die Tiefe. Endlos im Kreis. Das Skript
           berechnet je Kachel Verschiebung, Tiefe und Drehung und gibt sie als
           CSS-Variablen weiter; bewegt werden nur transform und opacity.
           ------------------------------------------------------------------ */
        safe('slider', function () {
            var slider = q('#hpp-process-slider');
            if (!slider) { return; }
            var viewport = q('.hpp-slider__viewport', slider);
            var track = q('.hpp-slider__track', slider);
            var slides = qa('.hpp-slide', slider);
            var dotsHost = q('.hpp-slider__dots', slider);
            var status = q('.hpp-slider__status', slider);
            var toggle = q('.hpp-slider__toggle', slider);
            var buttons = qa('.hpp-slider__btn', slider);
            var detail = q('.hpp-slider__detail', slider);
            var detailStep = detail ? q('.hpp-slider__detail-step', detail) : null;
            var detailTitle = detail ? q('.hpp-slider__detail-title', detail) : null;
            var detailText = detail ? q('.hpp-slider__detail-text', detail) : null;
            if (!viewport || !track || !slides.length) { return; }

            /* Kennwerte des Coverflow-Effekts */
            var ROTATE = 40;      /* Drehung der Nachbarn in Grad */
            var DEPTH = 100;      /* Tiefe je Schritt Abstand in px */
            var FIRST = 0.8;      /* Abstand des ersten Nachbarn, in Kachelbreiten */
            var NEXT = 0.5;       /* Abstand jedes weiteren Nachbarn */
            var VISIBLE = 3;      /* so viele Nachbarn je Seite sind zu sehen */

            var total = slides.length;
            var videos = slides.map(function (slide) { return q('.hpp-slide__video', slide); });
            /* Cover-Bild je Kachel (optional). Mit Cover muss für einen Nachbarn kein Video geladen werden. */
            var covers = slides.map(function (slide) { return q('.hpp-slide__cover', slide); });
            var labels = [];
            /* Zeile über dem Titel: „Schritt 3 von 10" oder das Wort aus der Kachel, z. B. „Einblick" */
            var kickers = [];
            var dots = [];
            var active = 0;
            /* Position als Kommazahl: ganze Zahl = ein Schritt steht mittig. Läuft endlos weiter. */
            var position = 0;
            var slideWidth = 400;
            /* Einstieg beim Laden: 0 = alle Kacheln liegen klein in der Mitte übereinander,
               1 = aufgefächert. Dazwischen blendet das CSS über. */
            var spread = 1;
            var detailShown = false;
            var inView = !hasIO;
            var armed = false;
            /* Bei „Bewegung reduzieren" laufen die Videos erst auf Wunsch */
            var paused = reduced;
            var announce = false;
            var canPlay = function () { return inView && !paused; };
            var mod = function (value) { return ((value % total) + total) % total; };
            /* Kürzester Weg im Kreis von der aktuellen Position zu einem Schritt */
            var wrap = function (value) { return value - total * Math.round(value / total); };

            var stepNames = slides.map(function (slide) {
                var step = q('.hpp-slide__step', slide);
                return step && step.textContent ? step.textContent.trim() : '';
            });
            var isStep = function (name) { return /^Schritt [0-9]+$/.test(name); };
            var stepCount = stepNames.filter(isStep).length;

            slides.forEach(function (slide, index) {
                var title = q('.hpp-slide__title', slide);
                /* Weiche Trennstriche aus dem Titel nicht mit vorlesen lassen */
                var label = title && title.textContent
                    ? title.textContent.replace(/\u00AD/g, '').trim()
                    : 'Prozessschritt ' + (index + 1);
                var kicker = isStep(stepNames[index])
                    ? stepNames[index] + ' von ' + stepCount
                    : (stepNames[index] || 'Einblick');
                labels.push(label);
                kickers.push(kicker);
                slide.setAttribute('role', 'group');
                slide.setAttribute('aria-roledescription', 'slide');
                slide.setAttribute('aria-label', kicker + ': ' + label);
                if (videos[index]) {
                    videos[index].setAttribute('aria-label', label);
                    videos[index].setAttribute('title', label);
                }
            });

            /* --- Videos --- */
            /* Stufe 1 = Eckdaten und erstes Bild, Stufe 2 = vorpuffern */
            var loadVideo = function (index, level) {
                var video = videos[index];
                if (!video) { return; }
                var have = parseInt(video.getAttribute('data-hpp-loaded') || '0', 10);
                if (have >= level) { return; }
                video.preload = level > 1 ? 'auto' : 'metadata';
                video.setAttribute('data-hpp-loaded', String(level));
                /* Neu laden nur beim ersten Mal, sonst verschwände das sichtbare Standbild kurz */
                if (have === 0) { video.load(); }
            };
            /* Damit ein Nachbar ein Bild zeigt: ein Stück vorspulen (manche Videos beginnen dunkel) */
            var primeFrame = function (video) {
                if (!video || video.getAttribute('data-hpp-primed') === '1') { return; }
                var prime = function () {
                    if (video.getAttribute('data-hpp-primed') === '1') { return; }
                    video.setAttribute('data-hpp-primed', '1');
                    if (!video.paused) { return; }
                    var time = isFinite(video.duration) && video.duration > 0
                        ? Math.min(0.05, Math.max(0, video.duration * 0.01))
                        : 0.01;
                    try { video.currentTime = time; } catch (error) { /* Sprung nicht möglich */ }
                };
                if (video.readyState >= 1) {
                    prime();
                } else {
                    video.addEventListener('loadedmetadata', prime, { once: true });
                }
            };
            var restart = function (video) {
                if (video.readyState > 0) {
                    try { video.currentTime = 0; } catch (error) { /* Sprung nicht möglich */ }
                } else {
                    video.addEventListener('loadedmetadata', function () {
                        try { video.currentTime = 0; } catch (error) { /* Sprung nicht möglich */ }
                    }, { once: true });
                }
            };
            /* Es lädt immer nur ein Video zur Zeit, damit auf langsamen Leitungen nichts den
               aktiven Schritt ausbremst: zuerst das aktive Video; ist es durchgehend abspielbar,
               folgt der nächste Schritt, danach der vorherige. Im Datensparmodus bleibt es beim
               aktiven Video. Kacheln ohne Cover-Bild holen ein Standbild aus ihrem Video. */
            var warmTicket = 0;
            var whenBuffered = function (video, next) {
                if (!video || video.readyState >= 4) { next(); return; }
                video.addEventListener('canplaythrough', next, { once: true });
            };
            var warm = function () {
                if (!armed) { return; }
                var ticket = warmTicket += 1;
                loadVideo(active, 2);
                var queue = lowData ? [] : [mod(active + 1), mod(active - 1)].filter(function (index) {
                    /* Große Dateien werden als Nachbar nicht vorgepuffert, nur als aktiver Schritt */
                    return videos[index] && videos[index].getAttribute('data-hpp-heavy') !== 'true';
                });
                var chain = function (previous) {
                    whenBuffered(videos[previous], function () {
                        if (ticket !== warmTicket || !queue.length) { return; }
                        var index = queue.shift();
                        loadVideo(index, 2);
                        chain(index);
                    });
                };
                chain(active);
                slides.forEach(function (slide, index) {
                    var distance = Math.abs(wrap(index - active));
                    if (distance === 0 || distance > VISIBLE || !videos[index] || covers[index]) { return; }
                    loadVideo(index, 1);
                    primeFrame(videos[index]);
                });
            };
            /* Gezeichnet wird nur das Video des aktiven Schritts, und erst, wenn es wirklich läuft
               (data-video="on"). Alle anderen Kacheln zeigen ihr Cover-Bild – so bewegen sich
               beim Blättern nur Bilder und keine Video-Ebenen. */
            var startTimer = 0;
            videos.forEach(function (video, index) {
                if (!video) { return; }
                video.addEventListener('playing', function () {
                    if (index === active) { slides[index].setAttribute('data-video', 'on'); }
                });
            });
            var armVideos = function () {
                if (armed) { return; }
                armed = true;
                videos.forEach(function (video) {
                    if (!video) { return; }
                    video.muted = true;
                    video.setAttribute('playsinline', '');
                    video.setAttribute('webkit-playsinline', '');
                });
                warm();
                if (canPlay() && videos[active]) { play(videos[active]); }
            };

            /* --- Anordnung --- */
            var measure = function () {
                var stageWidth = viewport.clientWidth;
                if (!stageWidth) { return; }
                slideWidth = Math.round(clamp(stageWidth * 0.34, 240, 480));
                var slideHeight = Math.round(slideWidth * 0.75);
                track.style.setProperty('--hpp-slide-w', slideWidth + 'px');
                track.style.setProperty('--hpp-slide-h', slideHeight + 'px');
                /* Etwas Luft oben und unten: gekippte Kacheln wirken am vorderen Rand höher */
                viewport.style.setProperty('--hpp-stage-h', (slideHeight + 56) + 'px');
            };
            var render = function () {
                slides.forEach(function (slide, index) {
                    var offset = wrap(index - position);
                    var distance = Math.abs(offset);
                    var side = offset < 0 ? -1 : 1;
                    var near = Math.min(distance, 1);
                    var shift = side * (near * FIRST + Math.max(0, distance - 1) * NEXT) * slideWidth * spread;
                    /* Zusammengeschoben ist nur die mittlere Kachel zu sehen */
                    var visible = distance < 0.5 ? 1 : clamp(VISIBLE + 0.5 - distance, 0, 1) * spread;
                    slide.style.setProperty('--hpp-x', shift.toFixed(1) + 'px');
                    slide.style.setProperty('--hpp-z', (-DEPTH * distance * spread).toFixed(1) + 'px');
                    slide.style.setProperty('--hpp-ry', (-ROTATE * side * near * spread).toFixed(2) + 'deg');
                    slide.style.setProperty('--hpp-shade', (near * spread).toFixed(3));
                    slide.style.setProperty('--hpp-o', visible.toFixed(3));
                    slide.style.zIndex = String(100 - Math.round(distance * 10));
                    slide.setAttribute('data-side', offset < 0 ? 'left' : 'right');
                    slide.setAttribute('data-offset', distance > VISIBLE + 0.5 ? 'far' : String(Math.round(distance)));
                });
            };

            /* --- Aktiver Schritt --- */
            var updateDetail = function () {
                if (!detail) { return; }
                var slide = slides[active];
                var title = q('.hpp-slide__title', slide);
                var text = q('.hpp-slide__text', slide);
                if (detailStep) { detailStep.textContent = kickers[active]; }
                if (detailTitle) { detailTitle.textContent = title ? title.textContent : labels[active]; }
                if (detailText) { detailText.textContent = text ? text.textContent : ''; }
                detail.hidden = false;
                /* Kurzes Einblenden bei jedem Wechsel, nicht beim ersten Befüllen */
                if (!detailShown) { detailShown = true; return; }
                detail.classList.remove('is-fresh');
                void detail.offsetWidth;
                detail.classList.add('is-fresh');
            };
            var updateControls = function () {
                dots.forEach(function (dot, index) {
                    dot.setAttribute('aria-current', index === active ? 'true' : 'false');
                });
                /* Für Screenreader ansagen, sobald der Nutzer selbst geblättert hat */
                if (status && announce) {
                    status.textContent = kickers[active] + ': ' + labels[active];
                }
            };
            var syncToggle = function () {
                if (!toggle) { return; }
                toggle.setAttribute('data-state', paused ? 'paused' : 'playing');
                toggle.setAttribute('aria-label', paused ? 'Videos abspielen' : 'Videos anhalten');
            };
            /* Nach jeder Bewegung: aktiven Schritt aus der Position ableiten */
            var settle = function (force) {
                var next = mod(Math.round(position));
                var changed = next !== active || force;
                active = next;
                slides.forEach(function (slide, index) {
                    var isActive = index === active;
                    var video = videos[index];
                    slide.setAttribute('data-active', isActive ? 'true' : 'false');
                    /* Nur der aktive Schritt liegt in der Tab-Reihenfolge */
                    slide.setAttribute('tabindex', isActive ? '0' : '-1');
                    if (!video) { return; }
                    if (!isActive) {
                        video.pause();
                        slide.removeAttribute('data-video');
                    } else if (armed && changed) {
                        /* Erst starten, wenn die Kachel angekommen ist: während der Bewegung
                           soll kein Video anlaufen und dekodiert werden */
                        var begin = function () {
                            if (index !== active) { return; }
                            restart(video);
                            if (canPlay()) { play(video); }
                        };
                        win.clearTimeout(startTimer);
                        if (force || reduced) {
                            begin();
                        } else {
                            startTimer = win.setTimeout(begin, 460);
                        }
                    }
                });
                if (!changed) { return; }
                warm();
                updateDetail();
                /* Lag der Fokus auf einer Kachel, wandert er zum aktiven Schritt mit */
                var focused = document.activeElement;
                if (focused && focused !== slides[active] && slides.indexOf(focused) >= 0) {
                    try { slides[active].focus({ preventScroll: true }); } catch (error) { slides[active].focus(); }
                }
                updateControls();
            };
            var moveBy = function (steps, userAction) {
                if (userAction) { announce = true; }
                position = Math.round(position) + steps;
                render();
                settle(false);
            };
            var goTo = function (index, userAction) {
                moveBy(wrap(index - Math.round(position)), userAction);
            };

            /* --- Punkte --- */
            if (dotsHost) {
                slides.forEach(function (slide, index) {
                    var dot = document.createElement('button');
                    dot.type = 'button';
                    dot.className = 'hpp-slider__dot';
                    dot.setAttribute('aria-label', kickers[index] + ': ' + labels[index]);
                    dot.addEventListener('click', function () { goTo(index, true); });
                    dotsHost.appendChild(dot);
                    dots.push(dot);
                });
            }

            /* --- Ziehen / Wischen / Tippen --- */
            var dragging = false;
            var startX = 0;
            var startPosition = 0;
            var delta = 0;
            var downSlide = null;
            var renderQueued = false;
            var endDrag = function (event, cancelled) {
                if (!dragging) { return; }
                dragging = false;
                slider.classList.remove('hpp-slider--dragging');
                try { viewport.releasePointerCapture(event.pointerId); } catch (error) { /* nicht gefangen */ }
                var distance = delta;
                var clicked = Math.abs(distance) <= 6 && downSlide ? slides.indexOf(downSlide) : -1;
                downSlide = null;
                delta = 0;
                if (cancelled) {
                    position = startPosition;
                } else if (clicked >= 0) {
                    position = startPosition;
                    if (clicked !== active) { announce = true; position += wrap(clicked - startPosition); }
                } else {
                    var target = Math.round(position);
                    /* Kurzer Wisch, der nicht bis zur Hälfte reicht: trotzdem einen Schritt weiter */
                    if (target === startPosition && Math.abs(distance) > 40) { target += distance < 0 ? 1 : -1; }
                    if (target !== startPosition) { announce = true; }
                    position = target;
                }
                render();
                settle(false);
            };
            viewport.addEventListener('pointerdown', function (event) {
                if (event.pointerType === 'mouse' && event.button !== 0) { return; }
                dragging = true;
                startX = event.clientX;
                position = Math.round(position);
                startPosition = position;
                delta = 0;
                downSlide = event.target && event.target.closest ? event.target.closest('.hpp-slide') : null;
                slider.classList.add('hpp-slider--dragging');
                try { viewport.setPointerCapture(event.pointerId); } catch (error) { /* nicht unterstützt */ }
            });
            win.addEventListener('pointermove', function (event) {
                if (!dragging) { return; }
                delta = event.clientX - startX;
                position = startPosition - delta / (slideWidth * FIRST);
                if (renderQueued) { return; }
                renderQueued = true;
                raf(function () {
                    renderQueued = false;
                    if (dragging) { render(); }
                });
            });
            win.addEventListener('pointerup', function (event) { endDrag(event, false); });
            win.addEventListener('pointercancel', function (event) { endDrag(event, true); });
            slider.addEventListener('dragstart', function (event) { event.preventDefault(); });

            /* --- Pfeile + Tastatur --- */
            buttons.forEach(function (button) {
                button.addEventListener('click', function () {
                    moveBy(button.getAttribute('data-dir') === 'next' ? 1 : -1, true);
                });
            });
            if (toggle) {
                toggle.addEventListener('click', function () {
                    paused = !paused;
                    if (paused) {
                        videos.forEach(function (video) { if (video) { video.pause(); } });
                    } else if (inView) {
                        armVideos();
                        play(videos[active]);
                    }
                    syncToggle();
                });
            }
            slider.addEventListener('keydown', function (event) {
                var key = event.key;
                if (key === 'ArrowRight' || key === 'PageDown') { event.preventDefault(); moveBy(1, true); }
                if (key === 'ArrowLeft' || key === 'PageUp') { event.preventDefault(); moveBy(-1, true); }
                if (key === 'Home') { event.preventDefault(); goTo(0, true); }
                if (key === 'End') { event.preventDefault(); goTo(total - 1, true); }
            });
            slides.forEach(function (slide, index) {
                slide.addEventListener('keydown', function (event) {
                    if (event.key !== 'Enter' && event.key !== ' ') { return; }
                    event.preventDefault();
                    goTo(index, true);
                });
            });

            /* --- Größe ändert sich: neu vermessen --- */
            var layoutQueued = false;
            var relayout = function () {
                if (layoutQueued) { return; }
                layoutQueued = true;
                raf(function () {
                    layoutQueued = false;
                    measure();
                    render();
                });
            };
            win.addEventListener('resize', relayout);
            if ('ResizeObserver' in win) {
                new win.ResizeObserver(relayout).observe(viewport);
            }

            /* --- Sichtbarkeit: Videos nur abspielen, wenn das Karussell zu sehen ist --- */
            if (hasIO) {
                new win.IntersectionObserver(function (entries) {
                    inView = entries.some(function (entry) { return entry.isIntersecting; });
                    if (!inView) {
                        videos.forEach(function (video) { if (video) { video.pause(); } });
                        return;
                    }
                    armVideos();
                    if (!paused) { play(videos[active]); }
                }, { threshold: 0.3 }).observe(slider);
                var nearObserver = new win.IntersectionObserver(function (entries) {
                    if (!entries.some(function (entry) { return entry.isIntersecting; })) { return; }
                    nearObserver.disconnect();
                    armVideos();
                }, { rootMargin: '600px 0px' });
                nearObserver.observe(slider);
            }

            /* --- Einstieg beim Laden: Ladeanzeige, dann zieht sich das Karussell auf ---
               Zuerst liegt nur die mittlere Kachel klein in der Bühnenmitte, darunter zählt
               die Ladeanzeige hoch, bis das erste Video ein Bild liefert. Dann wächst die
               Kachel auf volle Größe und die Nachbarn fächern sich auf. Läuft einmal;
               bei „Bewegung reduzieren" steht sofort der Endzustand. */
            var runIntro = function () {
                var loader = document.createElement('div');
                loader.className = 'hpp-slider__loader';
                loader.setAttribute('aria-hidden', 'true');
                var bar = document.createElement('span');
                bar.className = 'hpp-slider__loader-bar';
                var count = document.createElement('span');
                count.className = 'hpp-slider__loader-count';
                count.textContent = '0 %';
                loader.appendChild(bar);
                loader.appendChild(count);
                viewport.appendChild(loader);

                var started = win.performance.now();
                var shown = 0;
                var opened = false;
                var open = function () {
                    if (opened) { return; }
                    opened = true;
                    loader.style.setProperty('--hpp-load', '1');
                    count.textContent = '100 %';
                    /* Nachbarn folgen der Mitte mit kleinem Versatz, die nahen zuerst */
                    slides.forEach(function (slide, index) {
                        var distance = Math.abs(wrap(index - active));
                        slide.style.setProperty('--hpp-delay', (Math.min(distance, VISIBLE) * 70) + 'ms');
                    });
                    slider.classList.remove('hpp-slider--still');
                    slider.classList.remove('hpp-slider--intro');
                    slider.classList.add('hpp-slider--opening');
                    spread = 1;
                    track.style.setProperty('--hpp-s', '1');
                    render();
                    win.setTimeout(function () {
                        slider.classList.remove('hpp-slider--opening');
                        slides.forEach(function (slide) { slide.style.removeProperty('--hpp-delay'); });
                        if (loader.parentNode) { loader.parentNode.removeChild(loader); }
                    }, 1900);
                };
                /* Bereit, sobald die mittlere Kachel etwas zeigt: ihr Cover-Bild oder das erste Videobild */
                var firstFrame = function () {
                    var cover = covers[active];
                    if (cover) { return cover.complete && cover.naturalWidth > 0; }
                    return !videos[active] || videos[active].readyState >= 2;
                };
                var tick = function () {
                    if (opened) { return; }
                    var elapsed = win.performance.now() - started;
                    /* Mindestens 0,9 s zeigen; ohne Videobild spätestens nach 2,6 s weiter */
                    var finish = (firstFrame() && elapsed >= 900) || elapsed >= 2600;
                    var goal = finish ? 1 : Math.min(0.9, elapsed / 1000);
                    shown += (goal - shown) * (finish ? 0.24 : 0.12);
                    if (finish && shown > 0.985) {
                        win.setTimeout(open, 160);
                        loader.style.setProperty('--hpp-load', '1');
                        count.textContent = '100 %';
                        return;
                    }
                    loader.style.setProperty('--hpp-load', shown.toFixed(3));
                    count.textContent = Math.round(shown * 100) + ' %';
                    raf(tick);
                };
                armVideos();
                raf(tick);
                /* Sicherheitsnetz, falls der Animations-Takt steht (Fenster im Hintergrund) */
                win.setTimeout(open, 4200);
            };

            /* Erste Anordnung ohne Übergang, damit beim Laden nichts umherfliegt */
            slider.classList.add('hpp-slider--still');
            if (!reduced) {
                spread = 0;
                slider.classList.add('hpp-slider--intro');
                track.style.setProperty('--hpp-s', '0.42');
            }
            measure();
            render();
            settle(true);
            syncToggle();
            if (reduced) {
                raf(function () { raf(function () { slider.classList.remove('hpp-slider--still'); }); });
            } else {
                runIntro();
            }
            if (!hasIO) { armVideos(); }
        });

        /* ------------------------------------------------------------------
           FAQ-Akkordeon
           ------------------------------------------------------------------ */
        safe('faq', function () {
            var items = qa('.hpp-acc__item');
            if (!items.length) { return; }

            var setState = function (item, open, instant) {
                var head = q('.hpp-acc__head', item);
                var panel = q('.hpp-acc__panel', item);
                if (!head || !panel) { return; }

                item.classList.toggle('is-open', open);
                head.setAttribute('aria-expanded', open ? 'true' : 'false');

                if (open) {
                    panel.hidden = false;
                    panel.style.maxHeight = panel.scrollHeight + 48 + 'px';
                    return;
                }
                if (instant) {
                    panel.style.maxHeight = '0px';
                    panel.hidden = true;
                    return;
                }
                panel.hidden = false;
                panel.style.maxHeight = panel.scrollHeight + 'px';
                raf(function () { panel.style.maxHeight = '0px'; });
                win.setTimeout(function () {
                    if (!item.classList.contains('is-open')) { panel.hidden = true; }
                }, 360);
            };

            items.forEach(function (item, index) {
                var head = q('.hpp-acc__head', item);
                if (!head) { return; }
                setState(item, item.classList.contains('is-open') || index === 0, true);
                head.addEventListener('click', function () {
                    var willOpen = !item.classList.contains('is-open');
                    items.forEach(function (other) {
                        if (other !== item) { setState(other, false, false); }
                    });
                    setState(item, willOpen, false);
                });
            });

            win.addEventListener('resize', function () {
                items.forEach(function (item) {
                    if (!item.classList.contains('is-open')) { return; }
                    var panel = q('.hpp-acc__panel', item);
                    if (panel) {
                        panel.style.maxHeight = 'none';
                        panel.style.maxHeight = panel.scrollHeight + 48 + 'px';
                    }
                });
            });
        });

        /* ------------------------------------------------------------------
           Start
           ------------------------------------------------------------------ */
        var scrollQueued = false;
        var onScroll = function () {
            if (scrollQueued) { return; }
            scrollQueued = true;
            raf(function () {
                scrollQueued = false;
                measureTop();
            });
        };
        win.addEventListener('scroll', onScroll, { passive: true });
        win.addEventListener('resize', measureTop);
        win.addEventListener('load', measureTop);
        measureTop();
    };

    if (document.getElementById(ROOT_ID)) {
        boot();
    } else {
        document.addEventListener('DOMContentLoaded', boot);
    }
})();
