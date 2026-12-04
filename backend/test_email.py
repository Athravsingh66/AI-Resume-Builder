
from utils.email_utils import send_otp_email

otp = "123456"

receiver_email = "durgesh20336@gmail.com"

result = send_otp_email(receiver_email, otp)

if result:
    print("TEST PASSED: Check your inbox!")
else:
    print("TEST FAILED: Check your configuration.")
