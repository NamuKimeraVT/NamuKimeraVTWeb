/* Contact form: validates, posts JSON and reports the result in the page. */
class ContactForm {
    constructor(form, options) {
        this.form = form;
        this.endpoint = options.endpoint;
        this.i18n = options.i18n;
        this.status = form.querySelector('[data-form-status]');
        this.submit = form.querySelector('[type="submit"]');
        this.sending = false;
    }

    bind() {
        this.form.addEventListener('submit', (event) => this.handleSubmit(event));
    }

    readValues() {
        const correo = this.form.querySelector('#input-correo').value.trim();
        return {
            nombre: this.form.querySelector('#input-nombre').value.trim(),
            correo,
            email: correo, // form services such as Formspree use this field as the reply-to address
            mensaje: this.form.querySelector('#input-mensaje').value.trim(),
        };
    }

    showStatus(state, key) {
        this.status.hidden = false;
        this.status.dataset.state = state;
        this.status.dataset.i18n = key;
        this.status.textContent = this.i18n.t(key);
    }

    setSending(sending) {
        this.sending = sending;
        this.submit.disabled = sending;
        if (sending) this.showStatus('pending', 'contact.sending');
    }

    async post(values) {
        return fetch(this.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(values),
        });
    }

    finish(response) {
        if (!response.ok) return this.showStatus('error', 'contact.error');
        this.form.reset();
        return this.showStatus('success', 'contact.success');
    }

    async handleSubmit(event) {
        event.preventDefault();
        if (this.sending) return;
        this.setSending(true);
        try {
            this.finish(await this.post(this.readValues()));
        } catch (error) {
            this.showStatus('error', 'contact.network');
        } finally {
            this.submit.disabled = false;
            this.sending = false;
        }
    }
}

const contactFormElement = document.getElementById('form-contacto');
if (contactFormElement) {
    new ContactForm(contactFormElement, {
        endpoint: window.SiteData.contact.endpoint,
        i18n: window.I18n,
    }).bind();
}
