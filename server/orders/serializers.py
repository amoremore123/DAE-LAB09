from collections import Counter
from decimal import Decimal

from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework import serializers

from catalog.models import Product

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source='product.id', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_image = serializers.ImageField(source='product.image', read_only=True)
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'product_id', 'product_name', 'product_image',
                  'quantity', 'unit_price', 'subtotal']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Order
        fields = ['id', 'created_at', 'status', 'status_display', 'total', 'items']


class CartLineSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    """The client only sends product ids and quantities; prices come from the database."""

    items = CartLineSerializer(many=True, allow_empty=False)

    def validate_items(self, items):
        counts = Counter(item['product_id'] for item in items)
        repeated = [pid for pid, n in counts.items() if n > 1]
        if repeated:
            raise serializers.ValidationError(f'Repeated products: {repeated}.')
        return items

    @transaction.atomic
    def create(self, validated_data):
        lines = validated_data['items']
        ids = [line['product_id'] for line in lines]
        # Lock the rows so two simultaneous orders cannot sell the same unit.
        products = Product.objects.select_for_update().in_bulk(ids)

        errors = {}
        for line in lines:
            product = products.get(line['product_id'])
            if product is None:
                errors[str(line['product_id'])] = 'Product does not exist.'
            elif product.stock < line['quantity']:
                errors[str(product.id)] = (
                    f'Insufficient stock for {product.name}: '
                    f'requested {line["quantity"]}, available {product.stock}.'
                )
        if errors:
            raise serializers.ValidationError({'items': errors})

        order = Order.objects.create(user=self.context['request'].user)
        total = Decimal('0')
        for line in lines:
            product = products[line['product_id']]
            # Conditional, atomic discount: the UPDATE only matches while enough
            # stock remains, so a concurrent order can never take it below zero
            # (also on SQLite, where select_for_update is a no-op).
            updated = Product.objects.filter(
                pk=product.pk, stock__gte=line['quantity']
            ).update(stock=F('stock') - line['quantity'], updated_at=timezone.now())
            if not updated:
                raise serializers.ValidationError({'items': {
                    str(product.id): f'Insufficient stock for {product.name}: it was just sold out.'
                }})
            OrderItem.objects.create(
                order=order, product=product,
                quantity=line['quantity'], unit_price=product.price,
            )
            total += product.price * line['quantity']
        order.total = total
        order.save(update_fields=['total'])
        return order

    def to_representation(self, instance):
        return OrderSerializer(instance, context=self.context).data
