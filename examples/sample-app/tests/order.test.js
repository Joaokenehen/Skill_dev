const controller = require('../src/controllers/orderController');

const user = { id: 'u123', isAuthorized: true };
const order = { id: 'o901', items: [{ productId: 'p1', quantity: 2 }], total: 120.0 };

const result = controller.createOrder(user, order);
if (result.success && result.order && result.order.status === 'created') {
  console.log('Teste passou.');
  process.exit(0);
}
console.error('Teste falhou', result);
process.exit(1);
