function validateOrder(order) {
  if (!order || !order.items || !order.items.length) {
    throw new Error('O pedido deve conter ao menos um item.');
  }
  if (order.total <= 0) {
    throw new Error('O total do pedido deve ser maior que zero.');
  }
}

function createOrder(user, order) {
  validateOrder(order);
  return {
    id: order.id,
    status: 'created',
    userId: user.id,
    createdAt: new Date().toISOString()
  };
}

module.exports = { createOrder };
