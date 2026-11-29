"""Contact form backend.

Credentials are read from environment variables, never from the source:
    CONTACT_EMAIL          Gmail address that sends and receives the messages
    CONTACT_APP_PASSWORD   Gmail "app password" (not the normal account password)
    CONTACT_ALLOWED_ORIGIN Site origin allowed to call this API, e.g. https://namukimeravt.tecnology.site
"""
import os
import re
import smtplib
from email.message import EmailMessage

from flask import Flask, jsonify, request
from flask_cors import CORS

SMTP_HOST = 'smtp.gmail.com'
SMTP_PORT = 587
MAX_MESSAGE_LENGTH = 5000
EMAIL_PATTERN = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')

app = Flask(__name__)
CORS(app, origins=[os.environ.get('CONTACT_ALLOWED_ORIGIN', 'http://127.0.0.1:8765')])


def single_line(value):
    """Removes line breaks so user input cannot inject mail headers."""
    return re.sub(r'[\r\n]+', ' ', value or '').strip()


def read_form():
    data = request.get_json(silent=True) or {}
    return {
        'name': single_line(data.get('nombre')),
        'email': single_line(data.get('correo')),
        'message': (data.get('mensaje') or '').strip(),
    }


def validate(form):
    if not form['name'] or not form['message']:
        return 'Missing name or message.'
    if not EMAIL_PATTERN.match(form['email']):
        return 'Invalid email address.'
    if len(form['message']) > MAX_MESSAGE_LENGTH:
        return 'Message is too long.'
    return None


def build_message(form, owner):
    message = EmailMessage()
    message['Subject'] = f"Nuevo mensaje de contacto de {form['name']}"
    message['From'] = owner
    message['To'] = owner
    message['Reply-To'] = form['email']
    message.set_content(f"Nombre: {form['name']}\nCorreo: {form['email']}\nMensaje:\n{form['message']}")
    return message


def send(message, owner, password):
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
        server.starttls()
        server.login(owner, password)
        server.send_message(message)


def credentials():
    return os.environ.get('CONTACT_EMAIL'), os.environ.get('CONTACT_APP_PASSWORD')


@app.route('/enviar-formulario', methods=['POST'])
def submit_form():
    form = read_form()
    error = validate(form)
    if error:
        return jsonify({'status': 'error', 'message': error}), 400
    owner, password = credentials()
    if not owner or not password:
        return jsonify({'status': 'error', 'message': 'Server is not configured.'}), 500
    try:
        send(build_message(form, owner), owner, password)
    except smtplib.SMTPException:
        return jsonify({'status': 'error', 'message': 'Could not send the email.'}), 502
    return jsonify({'status': 'success'}), 200


if __name__ == '__main__':
    app.run(port=5000)
