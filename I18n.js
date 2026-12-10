// Language engine.
// - Spanish text lives in the HTML (source language).
// - Other languages come from window.I18N_DICTIONARIES[lang][key].
// - data-i18n="key" translates text; data-i18n-attr="attribute:key;attribute:key" translates attributes.
// - data-i18n-html marks values that contain inline markup.
(function (global) {
    'use strict';

    const SOURCE_LANGUAGE = 'es';
    const SUPPORTED_LANGUAGES = ['es', 'en'];
    const STORAGE_KEY = 'nkvt-language';
    const PENDING_CLASS = 'i18n-pending';
    const PENDING_TIMEOUT_MS = 3000;

    class LanguageStore {
        read() {
            try {
                return global.localStorage.getItem(STORAGE_KEY);
            } catch (error) {
                return null;
            }
        }

        write(language) {
            try {
                global.localStorage.setItem(STORAGE_KEY, language);
            } catch (error) {
                /* storage can be blocked; the choice then lasts for this page only */
            }
        }
    }

    class LanguageResolver {
        constructor(supported, fallback, store) {
            this.supported = supported;
            this.fallback = fallback;
            this.store = store;
        }

        normalize(value) {
            if (!value) return null;
            const base = String(value).slice(0, 2).toLowerCase();
            return this.supported.includes(base) ? base : null;
        }

        fromQuery() {
            const value = new URLSearchParams(global.location.search).get('lang');
            return this.normalize(value);
        }

        fromStore() {
            return this.normalize(this.store.read());
        }

        fromBrowser() {
            const languages = global.navigator.languages || [global.navigator.language];
            return languages.map((language) => this.normalize(language)).find(Boolean) || null;
        }

        resolve() {
            const fromQuery = this.fromQuery();
            if (fromQuery) {
                this.store.write(fromQuery);
                return fromQuery;
            }
            return this.fromStore() || this.fromBrowser() || this.fallback;
        }
    }

    class Dictionary {
        sources() {
            return global.I18N_DICTIONARIES || {};
        }

        has(language, key) {
            const table = this.sources()[language];
            return Boolean(table) && Object.prototype.hasOwnProperty.call(table, key);
        }

        get(language, key) {
            return this.has(language, key) ? this.sources()[language][key] : null;
        }
    }

    class TextFormatter {
        format(template, params) {
            if (!params) return template;
            return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match));
        }
    }

    class DomTranslator {
        constructor(dictionary) {
            this.dictionary = dictionary;
            this.contentOriginals = new WeakMap();
            this.attributeOriginals = new WeakMap();
        }

        apply(root, language) {
            root.querySelectorAll('[data-i18n]').forEach((element) => this.translateContent(element, language));
            root.querySelectorAll('[data-i18n-attr]').forEach((element) => this.translateAttributes(element, language));
        }

        isHtml(element) {
            return element.hasAttribute('data-i18n-html');
        }

        readContent(element) {
            return this.isHtml(element) ? element.innerHTML : element.textContent;
        }

        writeContent(element, text) {
            if (this.isHtml(element)) {
                element.innerHTML = text;
                return;
            }
            element.textContent = text;
        }

        rememberContent(element) {
            if (!this.contentOriginals.has(element)) {
                this.contentOriginals.set(element, this.readContent(element));
            }
            return this.contentOriginals.get(element);
        }

        translateContent(element, language) {
            const original = this.rememberContent(element);
            const translated = this.dictionary.get(language, element.dataset.i18n);
            this.writeContent(element, translated !== null ? translated : original);
        }

        parseAttributeSpec(spec) {
            return spec
                .split(';')
                .map((part) => part.trim())
                .filter(Boolean)
                .map((part) => {
                    const separator = part.indexOf(':');
                    return { attribute: part.slice(0, separator), key: part.slice(separator + 1) };
                });
        }

        rememberAttribute(element, attribute) {
            const stored = this.attributeOriginals.get(element) || new Map();
            if (!stored.has(attribute)) stored.set(attribute, element.getAttribute(attribute) || '');
            this.attributeOriginals.set(element, stored);
            return stored.get(attribute);
        }

        translateAttribute(element, attribute, key, language) {
            const original = this.rememberAttribute(element, attribute);
            const translated = this.dictionary.get(language, key);
            element.setAttribute(attribute, translated !== null ? translated : original);
        }

        translateAttributes(element, language) {
            this.parseAttributeSpec(element.dataset.i18nAttr).forEach(({ attribute, key }) =>
                this.translateAttribute(element, attribute, key, language)
            );
        }
    }

    class I18nService {
        constructor(resolver, store, dictionary, translator, formatter) {
            this.store = store;
            this.dictionary = dictionary;
            this.translator = translator;
            this.formatter = formatter;
            this.supported = resolver.supported;
            this.source = resolver.fallback;
            this.language = resolver.resolve();
            this.listeners = [];
            this.beforeListeners = [];
        }

        t(key, params) {
            const text = this.dictionary.get(this.language, key) ?? this.dictionary.get(this.source, key) ?? key;
            return this.formatter.format(text, params);
        }

        start() {
            this.refresh(global.document);
            this.markReady();
        }

        refresh(root) {
            this.translator.apply(root, this.language);
            this.syncDocument();
        }

        setLanguage(language) {
            if (!this.supported.includes(language) || language === this.language) return;
            this.beforeListeners.forEach((listener) => listener(language));
            this.language = language;
            this.store.write(language);
            this.refresh(global.document);
            this.listeners.forEach((listener) => listener(language));
        }

        onBeforeChange(listener) {
            this.beforeListeners.push(listener);
        }

        onChange(listener) {
            this.listeners.push(listener);
        }

        syncDocument() {
            const root = global.document.documentElement;
            root.lang = this.language;
            this.supported.forEach((code) => root.classList.toggle(`lang-${code}`, code === this.language));
        }

        markReady() {
            global.document.documentElement.classList.remove(PENDING_CLASS);
        }
    }

    class LanguageSwitcher {
        constructor(service, root) {
            this.service = service;
            this.root = root;
        }

        bind() {
            this.buttons().forEach((button) => button.addEventListener('click', () => this.service.setLanguage(button.dataset.setLanguage)));
            this.service.onChange(() => this.syncButtons());
            this.syncButtons();
        }

        buttons() {
            return Array.from(this.root.querySelectorAll('[data-set-language]'));
        }

        syncButtons() {
            this.buttons().forEach((button) => {
                button.setAttribute('aria-pressed', String(button.dataset.setLanguage === this.service.language));
            });
        }
    }

    function armPendingGuard(language) {
        if (language === SOURCE_LANGUAGE) return;
        const root = global.document.documentElement;
        root.classList.add(PENDING_CLASS);
        global.setTimeout(() => root.classList.remove(PENDING_CLASS), PENDING_TIMEOUT_MS);
    }

    const store = new LanguageStore();
    const resolver = new LanguageResolver(SUPPORTED_LANGUAGES, SOURCE_LANGUAGE, store);
    const service = new I18nService(resolver, store, new Dictionary(), new DomTranslator(new Dictionary()), new TextFormatter());

    armPendingGuard(service.language);
    service.syncDocument();

    global.I18n = service;
    global.I18nLanguageSwitcher = LanguageSwitcher;
})(window);
