from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Category, Product


class CatalogApiTests(APITestCase):
    def setUp(self):
        self.staff = get_user_model().objects.create_user('staff', password='x', is_staff=True)
        self.home = Category.objects.create(name='Hogar', description='Casa')
        self.sport = Category.objects.create(name='Deportes', description='Entrenar')
        Product.objects.create(category=self.home, name='Taza', price='10.00', stock=3)
        Product.objects.create(category=self.sport, name='Mat', price='20.00', stock=1)

    def test_product_list_nests_category(self):
        response = self.client.get('/api/products/')
        self.assertEqual(response.status_code, 200)
        first = response.json()[0]
        self.assertEqual(first['category']['name'], 'Deportes')
        self.assertEqual(first['category']['description'], 'Entrenar')

    def test_filter_by_category(self):
        response = self.client.get(f'/api/products/?category={self.home.id}')
        self.assertEqual([p['name'] for p in response.json()], ['Taza'])

    def test_create_with_category_id(self):
        self.client.force_authenticate(self.staff)
        response = self.client.post('/api/products/', {
            'name': 'Cojín', 'price': '15.00', 'stock': 2, 'category_id': self.home.id,
        }, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['category']['name'], 'Hogar')

    def test_update_and_delete(self):
        self.client.force_authenticate(self.staff)
        product = Product.objects.get(name='Taza')
        response = self.client.patch(f'/api/products/{product.id}/', {'price': '12.50'}, format='json')
        self.assertEqual(response.json()['price'], '12.50')
        self.assertEqual(self.client.delete(f'/api/products/{product.id}/').status_code, 204)

    def test_writes_require_staff(self):
        self.client.logout()
        response = self.client.post('/api/products/', {
            'name': 'X', 'price': '1.00', 'stock': 1, 'category_id': self.home.id,
        }, format='json')
        self.assertEqual(response.status_code, 401)

    def test_writes_are_staff_only(self):
        body = {'name': 'Cojín', 'price': '15.00', 'stock': 2, 'category_id': self.home.id}
        self.assertEqual(self.client.post('/api/products/', body, format='json').status_code, 401)
        customer = get_user_model().objects.create_user('cliente', password='x')
        self.client.force_authenticate(customer)
        self.assertEqual(self.client.post('/api/products/', body, format='json').status_code, 403)
        product = Product.objects.get(name='Taza')
        self.assertEqual(self.client.delete(f'/api/products/{product.id}/').status_code, 403)
