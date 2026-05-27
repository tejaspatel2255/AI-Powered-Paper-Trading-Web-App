import base64
import jwt

anon_key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFubmJocGFsY2N5cWljanJtdmZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk4MzU0MjEsImV4cCI6MjA5NTQxMTQyMX0.Rp5w_e_Yia492R-dYppUo-IQet1imAjK3SVmO-aTWIE'
secret_str = 'VG7KxWovIYXru88zsH0+4TB3VETwM7NgdMXI82uWKgD9TK9UJRBk/dqjdG74aq2JTG+UMvcTCUgsuM88f7XnoA=='
decoded_secret = base64.b64decode(secret_str)

print('--- Test 1: Raw String Secret ---')
try:
    payload = jwt.decode(anon_key, secret_str, algorithms=['HS256'], options={'verify_aud': False})
    print('Success!', payload)
except Exception as e:
    print('Failed:', type(e).__name__, e)

print('\n--- Test 2: Base64 Decoded Bytes Secret ---')
try:
    payload = jwt.decode(anon_key, decoded_secret, algorithms=['HS256'], options={'verify_aud': False})
    print('Success!', payload)
except Exception as e:
    print('Failed:', type(e).__name__, e)
