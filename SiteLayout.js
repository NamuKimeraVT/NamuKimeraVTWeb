/*
    Shared layout. Builds header, footer, service grids/tabs and link groups
    from window.SiteData so every page uses one navigation definition.
*/
(function (global) {
    'use strict';

    const EXTERNAL_REL = 'noopener noreferrer';

    class PageContext {
        constructor(location, data) {
            this.data = data;
            this.file = this.readFile(location.pathname);
        }

        readFile(pathname) {
            const last = pathname.split('/').pop();
            return last ? decodeURIComponent(last) : this.data.brand.home;
        }

        isFile(href) {
            return this.file === href;
        }

        inSection(sectionId) {
            const section = this.data.sections[sectionId];
            return this.file === section.index || this.file.startsWith(section.prefix);
        }

        serviceHref(sectionId, service) {
            return `${this.data.sections[sectionId].prefix}${service.file}.html`;
        }
    }

    class ElementFactory {
        constructor(doc, i18n) {
            this.doc = doc;
            this.i18n = i18n;
            this.handlers = {
                class: (element, value) => { element.className = value; },
                text: (element, value) => { element.textContent = value; },
                key: (element, value) => this.bindText(element, value),
            };
        }

        create(tag, props = {}, children = []) {
            const element = this.doc.createElement(tag);
            Object.entries(props).forEach(([name, value]) => this.applyProp(element, name, value));
            children.filter(Boolean).forEach((child) => element.appendChild(child));
            return element;
        }

        applyProp(element, name, value) {
            if (value === null || value === undefined || value === false) return;
            const handler = this.handlers[name];
            if (handler) {
                handler(element, value);
                return;
            }
            element.setAttribute(name, value === true ? '' : value);
        }

        bindText(element, key) {
            element.dataset.i18n = key;
            element.textContent = this.i18n.t(key);
        }

        bindAttribute(element, attribute, key) {
            const spec = element.dataset.i18nAttr ? `${element.dataset.i18nAttr};` : '';
            element.dataset.i18nAttr = `${spec}${attribute}:${key}`;
            element.setAttribute(attribute, this.i18n.t(key));
        }

        textElement(tag, key, props = {}) {
            return this.create(tag, { ...props, key });
        }
    }

    class NavigationView {
        constructor(factory, context, data) {
            this.factory = factory;
            this.context = context;
            this.data = data;
        }

        render() {
            const nav = this.factory.create('nav', { class: 'site-nav', id: 'site-nav' });
            this.factory.bindAttribute(nav, 'aria-label', 'nav.aria');
            const list = this.factory.create('ul', {}, [...this.data.navigation.map((item) => this.renderItem(item)), this.renderContact()]);
            nav.appendChild(list);
            return nav;
        }

        renderItem(item) {
            if (item.section) return this.renderSection(item);
            if (item.children) return this.renderMenu(item);
            return this.factory.create('li', {}, [this.renderLink(item.labelKey, item.href, this.context.isFile(item.href))]);
        }

        renderLink(labelKey, href, current) {
            return this.factory.create('a', { class: 'nav-link', href, key: labelKey, 'aria-current': current ? 'page' : null });
        }

        renderToggle(className) {
            const toggle = this.factory.create('button', { class: className, type: 'button', 'aria-expanded': 'false', 'data-submenu-toggle': '' });
            this.factory.bindAttribute(toggle, 'aria-label', 'nav.submenu');
            return toggle;
        }

        renderSection(item) {
            const section = this.data.sections[item.section];
            const link = this.renderLink(item.labelKey, section.index, this.context.inSection(item.section));
            const submenu = this.factory.create('ul', { class: 'submenu submenu--wide' }, this.data.services.map((service) => this.renderServiceLink(item.section, service)));
            return this.factory.create('li', { class: 'has-sub' }, [link, this.renderToggle('sub-toggle'), submenu]);
        }

        renderServiceLink(sectionId, service) {
            const href = this.context.serviceHref(sectionId, service);
            return this.factory.create('li', {}, [this.factory.create('a', { href, key: service.nameKey, 'aria-current': this.context.isFile(href) ? 'page' : null })]);
        }

        renderMenu(item) {
            const toggle = this.factory.create('button', { class: 'nav-link', type: 'button', 'aria-expanded': 'false', 'data-submenu-toggle': '', key: item.labelKey });
            const submenu = this.factory.create('ul', { class: 'submenu' }, item.children.map((child) => this.renderChild(child)));
            return this.factory.create('li', { class: 'has-sub' }, [toggle, submenu]);
        }

        renderChild(child) {
            const link = this.factory.create('a', { href: child.href, key: child.labelKey, 'aria-current': this.context.isFile(child.href) ? 'page' : null });
            return this.factory.create('li', {}, [link]);
        }

        renderContact() {
            const link = this.factory.create('a', { class: 'btn btn--primary', href: this.data.contact.page, key: 'nav.contact' });
            return this.factory.create('li', { class: 'nav-cta' }, [link]);
        }
    }

    class LanguageSwitchView {
        constructor(factory, i18n) {
            this.factory = factory;
            this.i18n = i18n;
        }

        render() {
            const group = this.factory.create('div', { class: 'lang-switch', role: 'group' });
            this.factory.bindAttribute(group, 'aria-label', 'common.language');
            group.appendChild(this.renderButton('es', 'ES', 'Español'));
            group.appendChild(this.renderButton('en', 'EN', 'English'));
            return group;
        }

        renderButton(code, label, name) {
            const pressed = String(this.i18n.language === code);
            return this.factory.create('button', { type: 'button', text: label, lang: code, title: name, 'data-set-language': code, 'aria-pressed': pressed });
        }
    }

    class HeaderView {
        constructor(factory, context, data, i18n) {
            this.factory = factory;
            this.navigation = new NavigationView(factory, context, data);
            this.switcher = new LanguageSwitchView(factory, i18n);
            this.data = data;
        }

        render() {
            const bar = this.factory.create('div', { class: 'site-header__bar' }, [this.renderBrand(), this.navigation.render(), this.renderActions()]);
            return this.factory.create('header', { class: 'site-header' }, [bar]);
        }

        renderBrand() {
            const { brand } = this.data;
            const logo = this.factory.create('img', { src: brand.avatar, alt: '', width: 40, height: 40 });
            const name = this.factory.create('span', { text: brand.name });
            return this.factory.create('a', { class: 'brand', href: brand.home }, [logo, name]);
        }

        renderActions() {
            const toggle = this.factory.create('button', { class: 'nav-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'site-nav', key: 'common.menu' });
            return this.factory.create('div', { class: 'header-actions' }, [this.switcher.render(), toggle]);
        }
    }

    class NavMenuController {
        constructor(header, doc) {
            this.header = header;
            this.doc = doc;
            this.nav = header.querySelector('.site-nav');
            this.mobileToggle = header.querySelector('.nav-toggle');
        }

        bind() {
            this.mobileToggle.addEventListener('click', () => this.setMobileOpen(!this.nav.classList.contains('is-open')));
            this.header.querySelectorAll('[data-submenu-toggle]').forEach((toggle) => toggle.addEventListener('click', () => this.toggleSubmenu(toggle)));
            this.doc.addEventListener('click', (event) => this.closeOnOutsideClick(event));
            this.doc.addEventListener('keydown', (event) => this.closeOnEscape(event));
        }

        setMobileOpen(open) {
            this.nav.classList.toggle('is-open', open);
            this.mobileToggle.setAttribute('aria-expanded', String(open));
        }

        toggleSubmenu(toggle) {
            const item = toggle.closest('.has-sub');
            const open = !item.classList.contains('is-open');
            this.closeSubmenus();
            this.setSubmenuOpen(item, open);
        }

        setSubmenuOpen(item, open) {
            item.classList.toggle('is-open', open);
            item.querySelector('[data-submenu-toggle]').setAttribute('aria-expanded', String(open));
        }

        closeSubmenus() {
            this.header.querySelectorAll('.has-sub.is-open').forEach((item) => this.setSubmenuOpen(item, false));
        }

        closeOnOutsideClick(event) {
            if (this.header.contains(event.target)) return;
            this.closeSubmenus();
            this.setMobileOpen(false);
        }

        closeOnEscape(event) {
            if (event.key !== 'Escape') return;
            this.closeSubmenus();
            this.setMobileOpen(false);
        }
    }

    class FooterView {
        constructor(factory, data) {
            this.factory = factory;
            this.data = data;
        }

        render() {
            const grid = this.factory.create('div', { class: 'wrap site-footer__grid' }, [this.renderBrand(), this.renderExplore(), this.renderFollow()]);
            const legal = this.factory.create('div', { class: 'wrap site-footer__legal' }, [this.renderLegal()]);
            return this.factory.create('footer', { class: 'site-footer' }, [grid, legal]);
        }

        renderBrand() {
            const { brand } = this.data;
            const logo = this.factory.create('img', { src: brand.avatar, alt: '', width: 44, height: 44, loading: 'lazy' });
            return this.factory.create('div', {}, [this.factory.create('p', { class: 'site-footer__brand' }, [logo, this.factory.create('span', { text: brand.name })])]);
        }

        renderColumn(titleKey, items) {
            const title = this.factory.textElement('h2', titleKey);
            return this.factory.create('div', {}, [title, this.factory.create('ul', {}, items)]);
        }

        renderExplore() {
            const items = this.data.footerLinks.map((link) => this.factory.create('li', {}, [this.factory.create('a', { href: link.href, key: link.labelKey })]));
            return this.renderColumn('footer.explore', items);
        }

        renderFollow() {
            const featured = this.data.linkGroups.flatMap((group) => group.items).filter((item) => item.featured);
            const items = featured.map((item) => this.factory.create('li', {}, [this.factory.create('a', { href: item.url, text: item.name, target: '_blank', rel: EXTERNAL_REL })]));
            return this.renderColumn('footer.follow', items);
        }

        renderLegal() {
            const year = this.factory.create('span', { text: `\u00A9 ${new Date().getFullYear()} ${this.data.brand.name}. ` });
            const text = this.factory.textElement('span', 'footer.legal');
            return this.factory.create('p', {}, [year, text]);
        }
    }

    class ServiceGridView {
        constructor(factory, context, data) {
            this.factory = factory;
            this.context = context;
            this.data = data;
        }

        render(sectionId, onlyAvailable) {
            const services = this.data.services.filter((service) => !onlyAvailable || this.isOpen(sectionId, service));
            return this.factory.create('div', { class: 'tiles' }, services.map((service) => this.renderTile(sectionId, service)));
        }

        isOpen(sectionId, service) {
            return sectionId !== 'commissions' || service.commissionsOpen;
        }

        renderMedia(service) {
            const media = this.factory.create('div', { class: 'tile__media' });
            if (!service.thumb) return media;
            media.appendChild(this.factory.create('img', { src: service.thumb, alt: '', loading: 'lazy', decoding: 'async', width: 640, height: 480 }));
            return media;
        }

        renderBody(sectionId, service) {
            const open = this.isOpen(sectionId, service);
            const title = this.factory.textElement('span', service.nameKey, { class: 'tile__title' });
            const badge = open ? null : this.factory.textElement('span', 'common.unavailable', { class: 'badge' });
            const cta = this.factory.textElement('span', this.data.sections[sectionId].cardKey, { class: 'tile__cta' });
            return this.factory.create('span', { class: 'tile__body' }, [title, badge, cta]);
        }

        renderTile(sectionId, service) {
            const open = this.isOpen(sectionId, service);
            const href = this.context.serviceHref(sectionId, service);
            return this.factory.create('a', { class: open ? 'tile' : 'tile tile--off', href }, [this.renderMedia(service), this.renderBody(sectionId, service)]);
        }
    }

    class ServiceTabsView {
        constructor(factory, context, data) {
            this.factory = factory;
            this.context = context;
            this.data = data;
        }

        render(sectionId) {
            const items = this.data.services.map((service) => this.renderItem(sectionId, service));
            const nav = this.factory.create('nav', { class: 'service-tabs' }, [this.factory.create('ul', {}, items)]);
            this.factory.bindAttribute(nav, 'aria-label', sectionId === 'commissions' ? 'tabs.commissions' : 'tabs.portfolio');
            return nav;
        }

        renderItem(sectionId, service) {
            const href = this.context.serviceHref(sectionId, service);
            const link = this.factory.create('a', { href, key: service.nameKey, 'aria-current': this.context.isFile(href) ? 'page' : null });
            return this.factory.create('li', {}, [link]);
        }
    }

    class LinkGroupsView {
        constructor(factory, data) {
            this.factory = factory;
            this.data = data;
        }

        render() {
            return this.factory.create('div', { class: 'link-groups' }, this.data.linkGroups.map((group) => this.renderGroup(group)));
        }

        renderGroup(group) {
            const list = this.factory.create('ul', { class: 'link-grid' }, group.items.map((item) => this.renderItem(item)));
            return this.factory.create('section', { class: 'link-group' }, [this.factory.textElement('h3', group.titleKey), list]);
        }

        renderItem(item) {
            const icon = this.factory.create('img', { src: item.icon, alt: '', width: 28, height: 28, loading: 'lazy' });
            const label = item.nameKey ? this.factory.textElement('span', item.nameKey) : this.factory.create('span', { text: item.name });
            const link = this.factory.create('a', { href: item.url, target: '_blank', rel: EXTERNAL_REL }, [icon, label]);
            return this.factory.create('li', {}, [link]);
        }
    }

    class SiteLayout {
        constructor(data, i18n, doc) {
            this.doc = doc;
            this.data = data;
            this.context = new PageContext(global.location, data);
            this.factory = new ElementFactory(doc, i18n);
            this.i18n = i18n;
        }

        mount() {
            this.mountHeader();
            this.mountFooter();
            this.mountServiceGrids();
            this.mountServiceTabs();
            this.mountLinkGroups();
        }

        hosts(selector) {
            return Array.from(this.doc.querySelectorAll(selector));
        }

        mountHeader() {
            const host = this.doc.getElementById('site-header');
            if (!host) return;
            const header = new HeaderView(this.factory, this.context, this.data, this.i18n).render();
            host.replaceWith(header);
            new NavMenuController(header, this.doc).bind();
        }

        mountFooter() {
            const host = this.doc.getElementById('site-footer');
            if (host) host.replaceWith(new FooterView(this.factory, this.data).render());
        }

        mountServiceGrids() {
            const view = new ServiceGridView(this.factory, this.context, this.data);
            this.hosts('[data-service-grid]').forEach((host) => {
                host.replaceChildren(view.render(host.dataset.serviceGrid, host.hasAttribute('data-only-available')));
            });
        }

        mountServiceTabs() {
            const view = new ServiceTabsView(this.factory, this.context, this.data);
            this.hosts('[data-service-tabs]').forEach((host) => host.replaceWith(view.render(host.dataset.serviceTabs)));
        }

        mountLinkGroups() {
            const view = new LinkGroupsView(this.factory, this.data);
            this.hosts('[data-link-groups]').forEach((host) => host.replaceChildren(view.render()));
        }
    }

    global.SiteLayout = SiteLayout;
})(window);
