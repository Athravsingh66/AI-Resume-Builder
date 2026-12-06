
import os
import requests
from dotenv import load_dotenv

load_dotenv()


def send_otp_email(receiver_email, otp):

    resend_api_key = os.getenv("RESEND_API_KEY")

    if not resend_api_key:
        print("Resend API key is missing.")
        return False

    message = {
        "from": "ReadyBuild Resume <onboarding@resend.dev>",
        "to": [receiver_email],
        "subject": "Verify Your Email - ReadyBuild Resume",
        "text": f"""
Hello!

Welcome to ReadyBuild Resume.

Your email verification OTP is:

{otp}

This OTP is valid for 5 minutes.

Please do not share this OTP with anyone.

Regards,
ReadyBuild Resume Team
"""
    }

    try:

        response = requests.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {resend_api_key}",
                "Content-Type": "application/json"
            },
            json=message,
            timeout=15
        )

        if response.status_code in (200, 201):

            print("OTP email sent successfully!")
            return True

        print("Resend email failed:", response.status_code, response.text)
        return False

    except Exception as e:

        print("Email sending failed:", str(e))
        return False
