from datetime import timedelta
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken


class TokenApiTests(APITestCase):
    def setUp(self):
        cache.clear()  # Reset the login throttle between tests.
        self.ana = get_user_model().objects.create_user(
            'ana', password='pass-ana-123', first_name='Ana', last_name='Ríos'
        )

    def obtain(self, password='pass-ana-123'):
        return self.client.post('/api/token/', {'username': 'ana', 'password': password}, format='json')

    def test_obtain_returns_access_and_refresh(self):
        response = self.obtain()
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(set(body), {'access', 'refresh'})
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {body["access"]}')
        me = self.client.get('/api/auth/me/').json()
        self.assertEqual(me['full_name'], 'Ana Ríos')
        self.assertNotIn('password', me)

    def test_wrong_password_is_401(self):
        self.assertEqual(self.obtain('wrong').status_code, 401)

    def test_me_requires_token(self):
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 401)

    def test_refresh_rotates_and_old_refresh_is_rejected(self):
        refresh = self.obtain().json()['refresh']
        first = self.client.post('/api/token/refresh/', {'refresh': refresh}, format='json')
        self.assertEqual(first.status_code, 200)
        self.assertIn('access', first.json())
        again = self.client.post('/api/token/refresh/', {'refresh': refresh}, format='json')
        self.assertEqual(again.status_code, 401)

    def test_expired_access_is_401(self):
        token = AccessToken.for_user(self.ana)
        token.set_exp(lifetime=-timedelta(seconds=1))
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 401)

    def test_logout_blacklists_refresh(self):
        tokens = self.obtain().json()
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {tokens["access"]}')
        self.assertEqual(self.client.post('/api/auth/logout/', {'refresh': tokens['refresh']}, format='json').status_code, 204)
        response = self.client.post('/api/token/refresh/', {'refresh': tokens['refresh']}, format='json')
        self.assertEqual(response.status_code, 401)

    def test_login_is_throttled(self):
        with mock.patch.dict('rest_framework.throttling.ScopedRateThrottle.THROTTLE_RATES', {'login': '3/min'}):
            codes = [self.obtain('wrong').status_code for _ in range(4)]
        self.assertEqual(codes, [401, 401, 401, 429])
