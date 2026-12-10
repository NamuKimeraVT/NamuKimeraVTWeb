// Motion layer powered by GSAP (core + ScrollTrigger + SplitText).
// - Opt-out friendly: does nothing if GSAP is missing or the visitor prefers reduced motion.
// - Text split by SplitText is reverted before a language change so translations never break.
(function (global) {
    'use strict';

    const REVEAL_SELECTORS = [
        '.tile', '.price-group', '.info-group', '.portfolio-column', '.client', '.qa',
        '.steps li', '.link-group', '.split', '.cell', '.terms',
    ];
    const HEADING_SELECTOR = '.page-head h1[data-i18n]:not([data-i18n-html]), .hero__lead[data-i18n]:not([data-i18n-html])';
    const CLEAR_PROPS = 'opacity,transform';

    class MotionPreferences {
        constructor(win) {
            this.query = win.matchMedia('(prefers-reduced-motion: reduce)');
        }

        get reduced() {
            return this.query.matches;
        }
    }

    class HeadingSplitter {
        constructor(gsap, SplitText) {
            this.gsap = gsap;
            this.SplitText = SplitText;
            this.splits = [];
        }

        split(root) {
            root.querySelectorAll(HEADING_SELECTOR).forEach((element) => this.splitElement(element));
        }

        splitElement(element) {
            const split = this.SplitText.create(element, { type: 'words' });
            this.splits.push(split);
            this.gsap.from(split.words, {
                opacity: 0,
                y: 18,
                duration: 0.6,
                ease: 'power3.out',
                stagger: 0.05,
                clearProps: CLEAR_PROPS,
            });
        }

        revertAll() {
            this.splits.forEach((split) => {
                this.gsap.killTweensOf(split.words);
                split.revert();
            });
            this.splits = [];
        }
    }

    class HeroIntro {
        constructor(gsap, doc) {
            this.gsap = gsap;
            this.doc = doc;
        }

        play() {
            const hero = this.doc.querySelector('.hero');
            if (!hero) return;
            const timeline = this.gsap.timeline({ defaults: { ease: 'power3.out', clearProps: CLEAR_PROPS } });
            timeline
                .from('.hero h1', { opacity: 0, y: 24, duration: 0.6 })
                .from('.hero__actions .btn', { opacity: 0, y: 16, duration: 0.45, stagger: 0.1 }, '-=0.25')
                .from('.hero__portrait', { opacity: 0, scale: 0.9, duration: 0.7 }, 0.1);
        }
    }

    class RevealBatches {
        constructor(gsap, ScrollTrigger) {
            this.gsap = gsap;
            this.ScrollTrigger = ScrollTrigger;
        }

        create(root) {
            const targets = Array.from(root.querySelectorAll(REVEAL_SELECTORS.join(',')));
            if (!targets.length) return;
            this.gsap.set(targets, { opacity: 0, y: 18 });
            this.ScrollTrigger.batch(targets, {
                start: 'top 92%',
                once: true,
                onEnter: (batch) => this.reveal(batch),
            });
        }

        reveal(batch) {
            this.gsap.to(batch, {
                opacity: 1,
                y: 0,
                duration: 0.5,
                ease: 'power2.out',
                stagger: 0.08,
                overwrite: true,
                clearProps: CLEAR_PROPS,
            });
        }
    }

    class Motion {
        constructor(win, i18n) {
            this.win = win;
            this.doc = win.document;
            this.i18n = i18n;
            this.preferences = new MotionPreferences(win);
        }

        canRun() {
            const { gsap, ScrollTrigger, SplitText } = this.win;
            return Boolean(gsap && ScrollTrigger && SplitText) && !this.preferences.reduced;
        }

        start() {
            if (!this.canRun()) return;
            const { gsap, ScrollTrigger, SplitText } = this.win;
            gsap.registerPlugin(ScrollTrigger, SplitText);
            this.splitter = new HeadingSplitter(gsap, SplitText);
            this.build(gsap, ScrollTrigger);
            this.bindLanguage(ScrollTrigger);
            this.win.addEventListener('load', () => ScrollTrigger.refresh());
        }

        build(gsap, ScrollTrigger) {
            this.splitter.split(this.doc);
            new HeroIntro(gsap, this.doc).play();
            new RevealBatches(gsap, ScrollTrigger).create(this.doc);
        }

        bindLanguage(ScrollTrigger) {
            this.i18n.onBeforeChange(() => this.splitter.revertAll());
            this.i18n.onChange(() => ScrollTrigger.refresh());
        }
    }

    new Motion(global, global.I18n).start();
})(window);
