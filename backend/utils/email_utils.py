
import os
import smtplib

from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()


def send_otp_email(receiver_email, otp):

    sender_email = os.getenv("MAIL_USERNAME")
    app_password = os.getenv("MAIL_PASSWORD")

    mail_server = os.getenv("MAIL_SERVER", "smtp.gmail.com")
    mail_port = int(os.getenv("MAIL_PORT", 587))

    if not sender_email or not app_password:
        print("Gmail configuration is missing.")
        return False

    try:
        message = EmailMessage()

        message["Subject"] = "Verify Your Email - ReadyBuild Resume"
        message["From"] = f"ReadyBuild Resume <{sender_email}>"
        message["To"] = receiver_email

        message.set_content(f"""
Hello!

Welcome to ReadyBuild Resume.

Your email verification OTP is:

{otp}

This OTP is valid for 5 minutes.

Please do not share this OTP with anyone.

Regards,
ReadyBuild Resume Team
""")

        with smtplib.SMTP(mail_server, mail_port, timeout=10) as server:

            server.starttls()

            server.login(sender_email, app_password)

            server.send_message(message)

        print("OTP email sent successfully!")
        return True

    except Exception as e:

        print("Email sending failed:", str(e))
        return False
