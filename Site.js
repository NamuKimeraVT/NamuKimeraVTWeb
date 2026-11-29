/* Entry point: build the shared layout, then apply the active language. */
(function (global) {
    'use strict';

    const layout = new global.SiteLayout(global.SiteData, global.I18n, global.document);
    layout.mount();
    global.I18n.start();
    new global.I18nLanguageSwitcher(global.I18n, global.document).bind();
})(window);
