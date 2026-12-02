from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase


class LoginApiTests(APITestCase):
    def setUp(self):
        get_user_model().objects.create_user(
            'ana', password='pass-ana-123', first_name='Ana', last_name='Ríos'
        )

    def test_login_success_returns_token_and_identity(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'ana', 'password': 'pass-ana-123',
        }, format='json')
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertTrue(body['token'])
        self.assertEqual(body['user']['full_name'], 'Ana Ríos')
        self.assertNotIn('password', body['user'])

        self.client.credentials(HTTP_AUTHORIZATION=f'Token {body["token"]}')
        self.assertEqual(self.client.get('/api/auth/me/').json()['username'], 'ana')

    def test_login_failure(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'ana', 'password': 'wrong',
        }, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('Invalid username or password.', response.json()['non_field_errors'])

    def test_me_requires_token(self):
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 401)
