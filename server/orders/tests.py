from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.test import APITestCase

from catalog.models import Category, Product

from .models import Order


class OrderApiTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.ana = User.objects.create_user('ana', password='pass-ana-123')
        self.luis = User.objects.create_user('luis', password='pass-luis-123')
        home = Category.objects.create(name='Hogar')
        self.cup = Product.objects.create(category=home, name='Taza', price='10.00', stock=5)
        self.last = Product.objects.create(category=home, name='Lámpara', price='99.90', stock=1)

    def auth(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

    def test_orders_require_authentication(self):
        self.assertEqual(self.client.get('/api/orders/').status_code, 401)
        response = self.client.post('/api/orders/', {'items': []}, format='json')
        self.assertEqual(response.status_code, 401)

    def test_server_computes_total_and_discounts_stock(self):
        self.auth(self.ana)
        response = self.client.post('/api/orders/', {
            'items': [{'product_id': self.cup.id, 'quantity': 3}],
        }, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['total'], '30.00')
        self.assertEqual(response.json()['status'], 'pending')
        self.cup.refresh_from_db()
        self.assertEqual(self.cup.stock, 2)

    def test_last_unit_second_order_is_rejected(self):
        self.auth(self.ana)
        line = {'items': [{'product_id': self.last.id, 'quantity': 1}]}
        self.assertEqual(self.client.post('/api/orders/', line, format='json').status_code, 201)
        second = self.client.post('/api/orders/', line, format='json')
        self.assertEqual(second.status_code, 400)
        self.assertIn('Insufficient stock', str(second.json()))
        self.last.refresh_from_db()
        self.assertEqual(self.last.stock, 0)
        self.assertEqual(Order.objects.count(), 1)

    def test_list_only_returns_own_orders(self):
        self.auth(self.ana)
        self.client.post('/api/orders/', {
            'items': [{'product_id': self.cup.id, 'quantity': 1}],
        }, format='json')
        self.auth(self.luis)
        self.assertEqual(self.client.get('/api/orders/').json(), [])

    def test_manipulated_total_is_ignored(self):
        self.auth(self.ana)
        response = self.client.post('/api/orders/', {
            'items': [{'product_id': self.cup.id, 'quantity': 2, 'unit_price': '0.01'}],
            'total': '1.00',
        }, format='json')
        self.assertEqual(response.status_code, 201)
        order = Order.objects.get(pk=response.json()['id'])
        self.assertEqual(str(order.total), '20.00')
        self.assertEqual(str(order.items.get().unit_price), '10.00')

    def test_other_users_order_is_404(self):
        self.auth(self.ana)
        order_id = self.client.post('/api/orders/', {
            'items': [{'product_id': self.cup.id, 'quantity': 1}],
        }, format='json').json()['id']
        self.auth(self.luis)
        self.assertEqual(self.client.get(f'/api/orders/{order_id}/').status_code, 404)
        self.auth(self.ana)
        self.assertEqual(self.client.get(f'/api/orders/{order_id}/').status_code, 200)
